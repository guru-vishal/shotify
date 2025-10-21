/* eslint-disable no-unused-vars */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, TrendingUp, Target, Award, Filter, Download, Share2, Play, Calendar, Upload as UploadIcon, MapPin } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { jsPDF } from 'jspdf';
import { useToast } from '../context/ToastContext';
import { Link } from 'react-router-dom';
import { guestStorage } from '../utils/guestStorage';
import GuestNotice from '../components/GuestNotice';
import GuestDataManager from '../components/GuestDataManager';

function Results() {
  const { makeAuthenticatedRequest, user } = useAuth();
  const toast = useToast();
  // read saved filters synchronously so initial render uses persisted values (prevents race/reset)
  const readSavedFiltersSync = () => {
    try {
      const baseKey = 'shotify:results:filters';
      const userKey = (user && (user.id || user._id || user.email)) ? `${baseKey}:${user.id || user._id || user.email}` : baseKey;
      let raw = null;
      let usedKey = null;
      raw = localStorage.getItem(userKey);
      if (raw) usedKey = userKey;
      if (!raw && baseKey !== userKey) {
        raw = localStorage.getItem(baseKey);
        if (raw) usedKey = baseKey;
      }
      if (!raw) return { usedKey: null, values: {} };
      const s = JSON.parse(raw);
      return { usedKey, values: s };
    } catch (err) {
      return { usedKey: null, values: {} };
    }
  };

  const _initialSavedRef = useRef(readSavedFiltersSync());
  const _initialSaved = _initialSavedRef.current;
  const [selectedPeriod, setSelectedPeriod] = useState(_initialSaved.values.selectedPeriod ?? '7days');
  const [shotTypeFilter, setShotTypeFilter] = useState(_initialSaved.values.shotTypeFilter ?? []);
  const [minConfidence, setMinConfidence] = useState(typeof _initialSaved.values.minConfidence === 'number' ? _initialSaved.values.minConfidence : 0);
  const [maxConfidence, setMaxConfidence] = useState(typeof _initialSaved.values.maxConfidence === 'number' ? _initialSaved.values.maxConfidence : 1);
  const [startDate, setStartDate] = useState(_initialSaved.values.startDate ?? '');
  const [endDate, setEndDate] = useState(_initialSaved.values.endDate ?? '');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(50);
  const [totalCount, setTotalCount] = useState(0);
  const [sort, setSort] = useState('uploadedAt_desc');
  const [activeThumb, setActiveThumb] = useState(null); // 'min' | 'max' | null
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  // track whether we've loaded (hydrated) stored filters; avoid saving defaults before hydration
  const hydratedRef = useRef(false);
  const filterBtnRef = useRef(null);
  const popoverRef = useRef(null);
  const [popoverStyle, setPopoverStyle] = useState({ top: 0, left: 0 });
  const [stats, setStats] = useState({
    totalShots: 0,
    avgConfidence: 0,
    bestConfidence: 0,
    totalSessions: 0
  });

  // Fetch user history and listen to filter changes (debounced)
  useEffect(() => {
    let mounted = true;
    let timer = null;

    const fetchWithFilters = async () => {
      try {
        // Guest path: read from local storage
        if (!user) {
          const guestHistory = guestStorage.getHistory();
          const guestStats = guestStorage.getStats();
          if (mounted) {
            if (guestHistory.length > 0) {
              setHistory(guestHistory);
              setStats(guestStats);
            } else {
              setHistory([]);
              updateStats([]);
            }
            setLoading(false);
          }
          return;
        }

        // Build query params for filters
        const params = new URLSearchParams();
        if (shotTypeFilter.length > 0) params.set('shotType', shotTypeFilter.join(','));
        if (minConfidence !== null && minConfidence !== undefined) params.set('minConfidence', minConfidence);
        if (maxConfidence !== null && maxConfidence !== undefined) params.set('maxConfidence', maxConfidence);
        if (startDate) params.set('startDate', startDate);
        if (endDate) params.set('endDate', endDate);
        params.set('page', page);
        params.set('limit', limit);

            params.set('sort', sort);
            const res = await makeAuthenticatedRequest(`/shot?${params.toString()}`);
        if (!mounted) return;
        if (res && res.ok) {
          const json = await res.json();
              setHistory(json.data || []);
              setTotalCount(json.total || 0);
              updateStats(json.data || []);
        } else {
          setHistory([]);
          updateStats([]);
        }
      } catch (err) {
        console.error('Filter fetch failed', err);
        toast.error('Failed to apply filters');
      } finally {
        if (mounted) setLoading(false);
      }
    };

    // Debounce rapid filter changes (300ms)
    setLoading(true);
    timer = setTimeout(fetchWithFilters, 300);

    return () => {
      mounted = false;
      if (timer) clearTimeout(timer);
    };
  // include all relevant deps so effect re-runs when filters change
  }, [makeAuthenticatedRequest, user, shotTypeFilter, minConfidence, maxConfidence, startDate, endDate, page, limit, sort, toast]);

  // Removed duplicate fetch effect: single debounced effect handles refetching

  // Update stats based on history data
  const updateStats = (historyData) => {
    const totalShots = historyData.length;
    const avgConfidence = historyData.length > 0 
      ? historyData.reduce((sum, item) => sum + item.confidence, 0) / historyData.length
      : 0;
    const bestConfidence = historyData.length > 0
      ? Math.max(...historyData.map(item => item.confidence))
      : 0;

    setStats({
      totalShots,
      avgConfidence,
      bestConfidence,
      totalSessions: totalShots
    });
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const periods = [
    { value: '7days', label: 'Last 7 Days' },
    { value: '30days', label: 'Last 30 Days' },
    { value: '3months', label: 'Last 3 Months' },
    { value: 'all', label: 'All Time' },
  ];

  const shotTypes = [
    'Cover Drive', 'Pull Shot', 'Straight Drive', 'Flick Shot', 'Lofted Drive', 'Defensive', 'Sweep', 'Hook', 'Cut'
  ];

  // Slider refs and handlers for custom dual-thumb
  const trackRef = useRef(null);
  const activeThumbRef = useRef(null);
  const minRef = useRef(minConfidence);
  const maxRef = useRef(maxConfidence);

  useEffect(() => { minRef.current = minConfidence; }, [minConfidence]);
  useEffect(() => { maxRef.current = maxConfidence; }, [maxConfidence]);

  // Persist filter state to localStorage so returning to the page restores them
  const baseStorageKey = 'shotify:results:filters';
  const getStorageKey = useCallback(() => {
    try {
      if (user && (user.id || user._id || user.email)) {
        const id = user.id || user._id || user.email;
        return `${baseStorageKey}:${id}`;
      }
    } catch (err) { /* ignore */ }
    return baseStorageKey;
  }, [user]);
  // avoid repeated toasts when effect re-runs; keep a ref to show restored message only once
  const restoredRef = useRef(false);
  // remember which storage key we loaded from so we save back to the same key
  const storageKeyRef = useRef(null);
  // keep a stable ref to toast so we don't need to include it in effect deps
  const toastRef = useRef(toast);
  useEffect(() => { toastRef.current = toast; }, [toast]);

  // Load saved filters on mount (show 'restored' toast only once)
  useEffect(() => {
    try {
      // Try user-specific key first, then fallback to base key to handle transient auth state
      const userKey = getStorageKey();
      const baseKey = baseStorageKey;
      let raw = null;
      let usedKey = null;
      // Try user key (may be same as baseKey when no user)
      raw = localStorage.getItem(userKey);
      if (raw) usedKey = userKey;
      // If nothing under user key and base key differs, try base key
      if (!raw && baseKey !== userKey) {
        raw = localStorage.getItem(baseKey);
        if (raw) usedKey = baseKey;
      }
      if (raw) {
        const s = JSON.parse(raw);
        // prefer saving back to the same key we read from
        storageKeyRef.current = usedKey || userKey;
        // If we had a synchronous saved key detected at startup, use it (ensures consistent write key)
        if (_initialSavedRef.current && _initialSavedRef.current.usedKey) {
          storageKeyRef.current = storageKeyRef.current || _initialSavedRef.current.usedKey;
        }
  // only show 'restored' toast if there is any meaningful non-default value
        const hasFilters = (
          (s.shotTypeFilter && s.shotTypeFilter.length > 0) ||
          (typeof s.minConfidence === 'number' && s.minConfidence !== 0) ||
          (typeof s.maxConfidence === 'number' && s.maxConfidence !== 1) ||
          Boolean(s.startDate) || Boolean(s.endDate) ||
          (s.sort && s.sort !== 'uploadedAt_desc') ||
          (s.selectedPeriod && s.selectedPeriod !== '7days') ||
          (typeof s.limit === 'number' && s.limit !== 50) ||
          (typeof s.page === 'number' && s.page !== 1)
        );
        if (!restoredRef.current && hasFilters) {
          // intentionally not showing restore toast
          restoredRef.current = true;
        }
        if (s.selectedPeriod) setSelectedPeriod(s.selectedPeriod);
        if (Array.isArray(s.shotTypeFilter)) setShotTypeFilter(s.shotTypeFilter);
        if (typeof s.minConfidence === 'number') setMinConfidence(s.minConfidence);
        if (typeof s.maxConfidence === 'number') setMaxConfidence(s.maxConfidence);
        if (s.startDate) setStartDate(s.startDate);
        if (s.endDate) setEndDate(s.endDate);
        if (s.sort) setSort(s.sort);
        if (typeof s.limit === 'number') setLimit(s.limit);
        if (typeof s.page === 'number') setPage(s.page);
        // debug: log loaded values so we can see what was applied
        // loaded values applied (from storage)
  }
    } catch (err) {
      // ignore read errors
    } finally {
      // mark hydration complete so save effect can run from now on
      hydratedRef.current = true;
    }
  }, [getStorageKey]);

  // Save filters whenever they change
  useEffect(() => {
    try {
      const toSave = {
        selectedPeriod,
        shotTypeFilter,
        minConfidence,
        maxConfidence,
        startDate,
        endDate,
        sort,
        page,
        limit
      };
      // do not write defaults to storage until we've attempted to hydrate saved filters
      if (!hydratedRef.current) return;
      const writeKey = storageKeyRef.current || getStorageKey();
  localStorage.setItem(writeKey, JSON.stringify(toSave));
    } catch (err) {
      // ignore save errors
    }
  }, [selectedPeriod, shotTypeFilter, minConfidence, maxConfidence, startDate, endDate, sort, page, limit, getStorageKey]);

  // Debug: log changes to filter state to help identify unexpected resets
  const prevSelectedPeriod = useRef(selectedPeriod);
  useEffect(() => {
    if (prevSelectedPeriod.current !== selectedPeriod) {
      prevSelectedPeriod.current = selectedPeriod;
    }
  }, [selectedPeriod]);

  const prevShotTypes = useRef(shotTypeFilter);
  useEffect(() => {
    const a = JSON.stringify(prevShotTypes.current || []);
    const b = JSON.stringify(shotTypeFilter || []);
    if (a !== b) {
      prevShotTypes.current = shotTypeFilter;
    }
  }, [shotTypeFilter]);

  const prevMin = useRef(minConfidence);
  useEffect(() => {
    if (prevMin.current !== minConfidence) {
      prevMin.current = minConfidence;
    }
  }, [minConfidence]);

  const prevMax = useRef(maxConfidence);
  useEffect(() => {
    if (prevMax.current !== maxConfidence) {
      prevMax.current = maxConfidence;
    }
  }, [maxConfidence]);

  const prevStart = useRef(startDate);
  useEffect(() => {
    if (prevStart.current !== startDate) {
      prevStart.current = startDate;
    }
  }, [startDate]);

  const prevEnd = useRef(endDate);
  useEffect(() => {
    if (prevEnd.current !== endDate) {
      prevEnd.current = endDate;
    }
  }, [endDate]);

  const onPointerMove = useCallback((e) => {
    if (!trackRef.current) return;
    const rect = trackRef.current.getBoundingClientRect();
    const clientX = (e.clientX !== undefined && e.clientX !== null) ? e.clientX : (e.touches && e.touches[0] && e.touches[0].clientX) || 0;
    let pct = (clientX - rect.left) / rect.width;
    pct = Math.max(0, Math.min(1, pct));
    if (activeThumbRef.current === 'min') {
      const newMin = Math.min(pct, maxRef.current);
      setMinConfidence(newMin);
    } else if (activeThumbRef.current === 'max') {
      const newMax = Math.max(pct, minRef.current);
      setMaxConfidence(newMax);
    }
    setPage(1);
  }, []);


  const onPointerUp = useCallback(() => {
    setActiveThumb(null);
    activeThumbRef.current = null;
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
  }, [onPointerMove]);

  useEffect(() => {
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [onPointerMove, onPointerUp]);

  // Close popover when clicking outside or pressing Escape
  useEffect(() => {
    if (!showFilters) return;
    const onDocClick = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target) && filterBtnRef.current && !filterBtnRef.current.contains(e.target)) {
        setShowFilters(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setShowFilters(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('touchstart', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('touchstart', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [showFilters]);

  const handleTrackPointerDown = useCallback((e) => {
    if (!trackRef.current) return;
    const rect = trackRef.current.getBoundingClientRect();
    const clientX = (e.clientX !== undefined && e.clientX !== null) ? e.clientX : (e.touches && e.touches[0] && e.touches[0].clientX) || 0;
    let pct = (clientX - rect.left) / rect.width;
    pct = Math.max(0, Math.min(1, pct));

    // choose nearest thumb
    const distToMin = Math.abs(pct - minRef.current);
    const distToMax = Math.abs(pct - maxRef.current);
    const chosen = distToMin <= distToMax ? 'min' : 'max';
    activeThumbRef.current = chosen;
    setActiveThumb(chosen);
    if (chosen === 'min') {
      const newMin = Math.min(pct, maxRef.current);
      setMinConfidence(newMin);
    } else {
      const newMax = Math.max(pct, minRef.current);
      setMaxConfidence(newMax);
    }
    setPage(1);

  try { e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* ignore pointer capture errors */ }
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  }, [onPointerMove, onPointerUp]);


  // Chart data removed — performance trends section was removed

  // Export history as CSV
  const handleExport = () => {
    if (!history || history.length === 0) {
      toast.info('No data available to export');
      return;
    }

    const headers = ['Uploaded At', 'Predicted Shot', 'Confidence', 'Video URL'];
    const rows = history.map((h) => [
      h.uploadedAt || h.uploadedAt === 0 ? new Date(h.uploadedAt).toISOString() : '',
      h.predictedShot || '',
      (h.confidence || 0).toString(),
      h.videoUrl || ''
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shotify-results-${new Date().toISOString()}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast.success('Export started — check your downloads folder');
  };

  // Share summary or copy to clipboard
  const handleShare = async () => {
    try {
      // Build a small PDF report
      const doc = new jsPDF({ unit: 'pt', format: 'a4' });
      const title = 'Shotify - Results Summary';
      doc.setFontSize(18);
      doc.text(title, 40, 60);

      doc.setFontSize(12);
      doc.text(`Total shots: ${stats.totalShots}`, 40, 90);
      doc.text(`Average confidence: ${(stats.avgConfidence*100).toFixed(1)}%`, 40, 110);
      doc.text(`Best confidence: ${(stats.bestConfidence*100).toFixed(1)}%`, 40, 130);
      doc.text(`Filters: ${shotTypeFilter.length > 0 ? shotTypeFilter.join(', ') : 'All'} | Date: ${startDate || '—'} → ${endDate || '—'}`, 40, 150);

      // Table header
      doc.setFontSize(12);
      doc.text('Top shots', 40, 180);
      const rows = history.slice(0, 10).map(h => [formatDate(h.uploadedAt), h.predictedShot || '', `${(h.confidence*100).toFixed(1)}%`]);
      let y = 200;
      rows.forEach((r) => {
        doc.text(r.join(' — '), 40, y);
        y += 18;
      });

      const pdfBlob = doc.output('blob');
      const fileName = `shotify-results-${new Date().toISOString()}.pdf`;

      // If Web Share with files is available, use it
      if (navigator.canShare && navigator.canShare({ files: [new File([pdfBlob], fileName, { type: 'application/pdf' })] })) {
        try {
          await navigator.share({ files: [new File([pdfBlob], fileName, { type: 'application/pdf' })], title: 'Shotify Results', text: 'Attached is the Shotify results summary.' });
          toast.success('Shared PDF successfully');
          return;
        } catch (err) {
          // fallback to download below
        }
      }

      // Fallback: download the PDF
      const url = URL.createObjectURL(pdfBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('PDF generated and downloaded');
    } catch (err) {
      console.error('Share failed', err);
      toast.error('Unable to create or share PDF');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">Performance Results</h1>
            <p className="text-gray-600 dark:text-gray-400">Review shots recognized by Shotify's AI and see it's confidence scores.</p>
          </div>
          
          <div className="mt-4 sm:mt-0 flex space-x-3">
            <motion.button
              ref={filterBtnRef}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                if (!showFilters && filterBtnRef.current) {
                  const rect = filterBtnRef.current.getBoundingClientRect();
                  const preferredLeft = rect.left + window.scrollX;
                  const top = rect.bottom + window.scrollY + 8;
                  // keep within viewport
                  const maxLeft = window.innerWidth - 840; // popover width + margin
                  const left = Math.max(8, Math.min(preferredLeft, maxLeft));
                  setPopoverStyle({ top, left });
                }
                setShowFilters(v => !v);
              }}
              aria-pressed={showFilters}
              className={`flex items-center px-4 py-2 rounded-lg border ${showFilters ? 'bg-primary-600 text-white border-primary-600' : 'bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300'}`}
            >
              <Filter className="h-4 w-4 mr-2" />
              Filters
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleExport}
              className="flex items-center px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors duration-200"
            >
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleShare}
              className="flex items-center px-4 py-2 btn-primary"
            >
              <Share2 className="h-4 w-4 mr-2" />
              Share Summary
            </motion.button>
          </div>
        </div>
      </motion.div>

      {/* Guest Notice */}
      {!user && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mb-6"
        >
          <GuestNotice type="results" />
        </motion.div>
      )}

      {/* Filters popover (toggleable) */}
      {showFilters && (
        <motion.div
          ref={popoverRef}
          initial={{ opacity: 0, y: -8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.98 }}
          transition={{ duration: 0.15 }}
          className="card p-4 shadow-xl w-[820px] z-50 backdrop-blur-sm bg-white/10 dark:bg-gray-900/50 border border-gray-200/10 dark:border-gray-700/20"
          style={{ position: 'absolute', top: popoverStyle.top, left: popoverStyle.left }}
          onMouseDown={(e) => e.stopPropagation()}
        >
        <div className="flex items-center mb-4">
          <Filter className="h-5 w-5 text-gray-400 mr-2" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Filters</h3>
          <div className="ml-auto">
            <button className="text-sm text-gray-500 hover:text-gray-700" onClick={() => setShowFilters(false)}>Close</button>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Time Period</label>
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="input-primary"
            >
              {periods.map((period) => (
                <option key={period.value} value={period.value}>
                  {period.label}
                </option>
              ))}
            </select>
            <div className="mt-3">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Sort By</label>
              <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} className="input-primary">
                <option value="uploadedAt_desc">Date (newest)</option>
                <option value="uploadedAt_asc">Date (oldest)</option>
                <option value="confidence_desc">Confidence (high → low)</option>
                <option value="confidence_asc">Confidence (low → high)</option>
              </select>
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Shot Type</label>
              <div className="flex items-center gap-2 mb-2">
                <button
                  type="button"
                  onClick={() => setShotTypeFilter(shotTypes.slice())}
                  className="px-2 py-1 text-sm rounded-md bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50"
                >
                  Select all
                </button>
                <button
                  type="button"
                  onClick={() => setShotTypeFilter([])}
                  className="px-2 py-1 text-sm rounded-md bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50"
                >
                  Clear
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {shotTypes.map((s) => {
                  const active = shotTypeFilter.includes(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setPage(1);
                        setShotTypeFilter(prev => {
                          if (prev.includes(s)) return prev.filter(p => p !== s);
                          return [...prev, s];
                        });
                      }}
                      aria-pressed={active}
                      className={`text-sm px-3 py-2 rounded-lg border transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary-500 ${active ? 'bg-primary-600 text-white border-primary-600' : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700 hover:shadow-sm'}`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Confidence Range moved to right column */}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Date Range</label>
            <div className="flex space-x-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="input-primary"
              />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="input-primary"
              />
            </div>

            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Confidence Range</label>
              <div className="space-y-2">
                {/* Custom dual-thumb slider using explicit draggable handles (pointer events) */}
                <div className="relative h-10">
                  <div ref={trackRef} onPointerDown={handleTrackPointerDown} className="absolute left-0 right-0 top-3 h-1 rounded bg-gray-200 dark:bg-gray-700" />
                  <div
                    className="absolute top-3 h-1 rounded bg-primary-600"
                    style={{
                      left: `${Math.round(minConfidence * 100)}%`,
                      right: `${100 - Math.round(maxConfidence * 100)}%`
                    }}
                  />

                  {/* Left (min) handle */}
                  <div
                    role="slider"
                    aria-label="Minimum confidence"
                    tabIndex={0}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      try { e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* ignore pointer capture errors */ }
                      setActiveThumb('min');
                      activeThumbRef.current = 'min';
                      window.addEventListener('pointermove', onPointerMove);
                      window.addEventListener('pointerup', onPointerUp);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                        setMinConfidence(prev => Math.max(0, Math.min(maxConfidence, +(prev - 0.01).toFixed(3)))); setPage(1);
                      } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                        setMinConfidence(prev => Math.min(maxConfidence, +(prev + 0.01).toFixed(3))); setPage(1);
                      }
                    }}
                    className={`absolute transform -translate-x-1/2 w-4 h-4 rounded-full bg-white border-2 border-primary-600 shadow cursor-pointer ${activeThumb === 'min' ? 'scale-110' : ''}`}
                    style={{ left: `${Math.round(minConfidence * 100)}%`, top: '8px', zIndex: activeThumb === 'min' ? 50 : 40 }}
                  />

                  {/* Right (max) handle */}
                  <div
                    role="slider"
                    aria-label="Maximum confidence"
                    tabIndex={0}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      try { e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* ignore pointer capture errors */ }
                      setActiveThumb('max');
                      activeThumbRef.current = 'max';
                      window.addEventListener('pointermove', onPointerMove);
                      window.addEventListener('pointerup', onPointerUp);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                        setMaxConfidence(prev => Math.max(minConfidence, +(prev - 0.01).toFixed(3))); setPage(1);
                      } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                        setMaxConfidence(prev => Math.min(1, +(prev + 0.01).toFixed(3))); setPage(1);
                      }
                    }}
                    className={`absolute transform -translate-x-1/2 w-4 h-4 rounded-full bg-white border-2 border-primary-600 shadow cursor-pointer ${activeThumb === 'max' ? 'scale-110' : ''}`}
                    style={{ left: `${Math.round(maxConfidence * 100)}%`, top: '8px', zIndex: activeThumb === 'max' ? 50 : 40 }}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <input
                      aria-label="Min confidence percent"
                      type="number"
                      min={0}
                      max={100}
                      value={Math.round(minConfidence * 100)}
                      onChange={(e) => {
                        let v = Number(e.target.value || 0);
                        v = Math.max(0, Math.min(100, v));
                        const newMin = Math.min(v / 100, maxConfidence);
                        setMinConfidence(newMin);
                        setPage(1);
                      }}
                      className="w-20 input-primary"
                    />
                    <span className="text-sm text-gray-600 dark:text-gray-400">to</span>
                    <input
                      aria-label="Max confidence percent"
                      type="number"
                      min={0}
                      max={100}
                      value={Math.round(maxConfidence * 100)}
                      onChange={(e) => {
                        let v = Number(e.target.value || 100);
                        v = Math.max(0, Math.min(100, v));
                        const newMax = Math.max(v / 100, minConfidence);
                        setMaxConfidence(newMax);
                        setPage(1);
                      }}
                      className="w-20 input-primary"
                    />
                    <span className="text-sm text-gray-600 dark:text-gray-400">%</span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => { setMinConfidence(0); setMaxConfidence(1); setPage(1); }}
                      className="px-2 py-1 text-sm rounded-md bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200"
                    >All</button>
                    <button
                      type="button"
                      onClick={() => { setMinConfidence(0.8); setMaxConfidence(1); setPage(1); }}
                      className="px-2 py-1 text-sm rounded-md bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200"
                    >≥ 80%</button>
                    <button
                      type="button"
                      onClick={() => { setMinConfidence(0.9); setMaxConfidence(1); setPage(1); }}
                      className="px-2 py-1 text-sm rounded-md bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200"
                    >≥ 90%</button>
                  </div>
                </div>

                <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">{Math.round(minConfidence*100)}% — {Math.round(maxConfidence*100)}%</div>
              </div>
            </div>

            <div className="mt-4 flex items-center space-x-2">
              <button
                onClick={() => {
                  setShotTypeFilter([]);
                  setMinConfidence(0);
                  setMaxConfidence(1);
                  setStartDate('');
                  setEndDate('');
                  setPage(1);
                    try { localStorage.removeItem(storageKeyRef.current || getStorageKey()); } catch (err) { /* ignore clear errors */ }
                }}
                className="px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-sm"
              >
                Clear Filters
              </button>

              <button
                onClick={() => setPage(1)}
                className="px-3 py-2 btn-primary text-sm"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      </motion.div>
      )}

      {/* Metrics Overview */}
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          <span className="ml-2 text-gray-600 dark:text-gray-400">Loading results...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            whileHover={{ scale: 1.02, y: -2 }}
            className="card p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <Target className="h-8 w-8 text-primary-600 dark:text-primary-400" />
              <span className="text-2xl font-bold text-primary-600 dark:text-primary-400">
                {stats.totalShots}
              </span>
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-1">Total Shots</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">Analyzed shots identified by our AI</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            whileHover={{ scale: 1.02, y: -2 }}
            className="card p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <TrendingUp className="h-8 w-8 text-secondary-600 dark:text-secondary-400" />
              <span className="text-2xl font-bold text-secondary-600 dark:text-secondary-400">
                {(stats.avgConfidence * 100).toFixed(1)}%
              </span>
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-1">Avg Confidence</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">Average model confidence (higher = more certain)</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            whileHover={{ scale: 1.02, y: -2 }}
            className="card p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <Award className="h-8 w-8 text-green-600 dark:text-green-400" />
              <span className="text-2xl font-bold text-green-600 dark:text-green-400">
                {(stats.bestConfidence * 100).toFixed(1)}%
              </span>
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-1">Best Score</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">Highest single-shot confidence recorded</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            whileHover={{ scale: 1.02, y: -2 }}
            className="card p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <BarChart3 className="h-8 w-8 text-blue-600 dark:text-blue-400" />
              <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {stats.totalSessions}
              </span>
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-1">Clips</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">Clips analyzed by Shotify</p>
          </motion.div>
        </div>
      )}

      {/* Performance Trends removed */}

      {/* Shot Analysis History */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.8 }}
        className="card p-6"
      >
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-6">Shot Analysis History</h3>
        
        {history.length === 0 ? (
          <div className="text-center py-8">
            <Target className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500 dark:text-gray-400 mb-2">No analysis history yet</p>
            <p className="text-sm text-gray-400 dark:text-gray-500 mb-4">Upload your first clip and our AI will label the detected shot plus provide a confidence score and quick tips.</p>
            <Link
              to="/upload"
              className="btn-primary inline-flex items-center"
            >
              <UploadIcon className="h-4 w-4 mr-2" />
              Upload Video
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {history.map((item, index) => (
              <motion.div
                key={item.id || index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: 0.9 + index * 0.1 }}
                className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors duration-200"
              >
                <div className="flex items-center space-x-4">
                  <div className="flex-shrink-0">
                      <div className="w-12 h-12 bg-green-50 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                        <MapPin className="h-6 w-6 text-green-600 dark:text-green-400" />
                      </div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900 dark:text-gray-100">{item.predictedShot}</h4>
                    <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-400">
                      <Calendar className="h-4 w-4" />
                      <span>{formatDate(item.uploadedAt)}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-primary-600 dark:text-primary-400">
                    {(item.confidence * 100).toFixed(1)}%
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">Confidence</div>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium mt-1 ${
                    item.confidence >= 0.9 ? 'bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-300' :
                    item.confidence >= 0.8 ? 'bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-300' :
                    'bg-yellow-100 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-300'
                  }`}>
                    {item.confidence >= 0.9 ? 'Excellent' :
                     item.confidence >= 0.8 ? 'Good' : 'Fair'}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>

      {/* Pagination Controls */}
      {totalCount > 0 && (
        <div className="mt-6 flex items-center justify-between">
          <div className="text-sm text-gray-600 dark:text-gray-400">Showing {(page-1)*limit + 1} - {Math.min(page*limit, totalCount)} of {totalCount}</div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-2 bg-white dark:bg-gray-700 border rounded"
            >Prev</button>
            <div className="text-sm">Page</div>
            <input
              type="number"
              min={1}
              max={Math.ceil(totalCount / limit)}
              value={page}
              onChange={(e) => setPage(Math.max(1, Number(e.target.value || 1)))}
              className="w-16 input-primary text-center"
            />
            <button
              onClick={() => setPage(p => Math.min(Math.ceil(totalCount/limit), p + 1))}
              disabled={page >= Math.ceil(totalCount / limit)}
              className="px-3 py-2 bg-white dark:bg-gray-700 border rounded"
            >Next</button>

            <select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }} className="input-primary ml-4">
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
        </div>
      )}

      {/* Guest Data Management */}
      {!user && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="mt-8"
        >
          <GuestDataManager />
        </motion.div>
      )}
    </div>
  );
}

export default Results;