/* eslint-disable no-unused-vars */
import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Upload as UploadIcon, FileVideo, FileImage, File, CheckCircle, AlertCircle, Play, Clock, Target, MapPin } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useNavigate } from 'react-router-dom';
import { guestStorage } from '../utils/guestStorage';
import GuestNotice from '../components/GuestNotice';

function Upload() {
  const { makeAuthenticatedRequest, user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [videoPreview, setVideoPreview] = useState(null);
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    handleFiles(files);
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    handleFiles(files);
  };

  const handleFiles = (files) => {
    setUploading(true);
    
    // Filter for video files only for cricket analysis
    const videoFiles = files.filter(file => file.type.startsWith('video/'));
    const allFiles = files;
    
    if (allFiles.length === 0) {
      toast.error('No files selected. Please try again.');
      setUploading(false);
      return;
    }

    toast.info(`Uploading ${allFiles.length} file${allFiles.length > 1 ? 's' : ''}...`);
    
    // Create video preview for the first video file
    if (videoFiles.length > 0) {
      const videoUrl = URL.createObjectURL(videoFiles[0]);
      setVideoPreview(videoUrl);
      setSelectedFile(videoFiles[0]);
    }
    
    // Simulate upload process
    allFiles.forEach((file, index) => {
      setTimeout(() => {
        setUploadedFiles(prev => [...prev, {
          id: Date.now() + index,
          name: file.name,
          size: file.size,
          type: file.type,
          status: 'completed',
          progress: 100,
          file: file
        }]);
        
        if (index === allFiles.length - 1) {
          setUploading(false);
          toast.success(`Successfully uploaded ${allFiles.length} file${allFiles.length > 1 ? 's' : ''}!`);
        }
      }, (index + 1) * 1000);
    });
  };

  const handleAnalyze = async () => {
    if (!selectedFile) {
      toast.error('Please select a video file for analysis');
      return;
    }

    setAnalyzing(true);
    setAnalysisResult(null);

    try {
      // Create FormData for file upload
      const formData = new FormData();
      formData.append('video', selectedFile);

      // Try to send to backend API
      const response = await makeAuthenticatedRequest('/shot/predict', {
        method: 'POST',
        body: formData,
        headers: {
          // Don't set Content-Type for FormData, let browser set it
        }
      });

      if (response && response.ok) {
        const result = await response.json();
        setAnalysisResult(result);
        toast.success(`Analysis complete! Detected: ${result.predictedShot} with ${(result.confidence * 100).toFixed(1)}% confidence.`);
        
        // Auto-save to history for authenticated users
        if (user) {
          await makeAuthenticatedRequest('/shot/save', {
            method: 'POST',
            body: JSON.stringify({
              videoName: selectedFile.name,
              predictedShot: result.predictedShot,
              confidence: result.confidence,
              processingTime: result.processingTime
            })
          });
        } else {
          // Save to local storage for guest users
          guestStorage.saveAnalysis({
            videoName: selectedFile.name,
            predictedShot: result.predictedShot,
            confidence: result.confidence,
            processingTime: result.processingTime
          });
        }
      } else {
        throw new Error('Analysis failed');
      }
    } catch (error) {
      console.error('Analysis error:', error);
      toast.error('Analysis failed. Please try again or check your connection.');
  // Leave analysisResult null so user can retry.
      setAnalyzing(false);
      return;
    }
    
    setAnalyzing(false);
  };

  const getFileIcon = (type) => {
    if (type.startsWith('video/')) return FileVideo;
    if (type.startsWith('image/')) return FileImage;
    return File;
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">Upload Clip</h1>
  <p className="text-gray-600 dark:text-gray-400">Upload cricket clip videos or images for analysis</p>
      </motion.div>

      {/* Guest Notice */}
      {!user && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mb-6"
        >
          <GuestNotice type="upload" />
        </motion.div>
      )}

      {/* Upload Area */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="card p-8 mb-8"
      >
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => { try { fileInputRef.current && fileInputRef.current.click(); } catch (e) { /* ignore */ } }}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); try { fileInputRef.current && fileInputRef.current.click(); } catch (err) { /* ignore */ } } }}
          role="button"
          tabIndex={0}
          className={`border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300 ${
            isDragging
              ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
              : 'border-gray-300 dark:border-gray-600 hover:border-primary-400 dark:hover:border-primary-500 hover:bg-gray-50 dark:hover:bg-gray-800'
          }`}
        >
          <motion.div
            animate={isDragging ? { scale: 1.1 } : { scale: 1 }}
            transition={{ duration: 0.2 }}
          >
            <UploadIcon className="h-16 w-16 text-primary-500 mx-auto mb-4" />
          </motion.div>
          
          <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
            {isDragging ? 'Drop files here' : 'Upload Clip Files'}
          </h3>
          
            <p className="text-gray-600 dark:text-gray-400 mb-6">
            Drag and drop your files here, or{' '}
            <label className="text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 cursor-pointer font-medium">
              browse
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="video/*,image/*"
                onChange={handleFileSelect}
                className="hidden"
              />
            </label>
          </p>
          
          <div className="flex flex-wrap justify-center gap-2 text-sm text-gray-500 dark:text-gray-400">
            <span className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-3 py-1 rounded-full">Video files</span>
            <span className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-3 py-1 rounded-full">Max 100MB</span>
          </div>
        </div>
      </motion.div>

      {/* Upload Progress */}
      {uploading && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card p-6 mb-8"
        >
          <div className="flex items-center mb-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600 mr-3"></div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Uploading Files...</h3>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div className="bg-primary-600 dark:bg-primary-500 h-2 rounded-full animate-pulse" style={{ width: '60%' }}></div>
          </div>
        </motion.div>
      )}

      {/* Uploaded Files */}
      {uploadedFiles.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="card p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center">
            <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
            Uploaded Files ({uploadedFiles.length})
          </h3>
          
          <div className="space-y-3">
            {uploadedFiles.map((file, index) => {
              const FileIcon = getFileIcon(file.type);
              return (
                <motion.div
                  key={file.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg"
                >
                  <div className="flex items-center">
                    <FileIcon className="h-8 w-8 text-primary-600 dark:text-primary-400 mr-3" />
                    <div>
                      <p className="font-medium text-gray-900 dark:text-gray-100">{file.name}</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{formatFileSize(file.size)}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center">
                    {file.status === 'completed' ? (
                      <CheckCircle className="h-6 w-6 text-green-500" />
                    ) : (
                      <AlertCircle className="h-6 w-6 text-yellow-500" />
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>

          {uploadedFiles.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-600"
            >
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleAnalyze}
                disabled={analyzing || !selectedFile}
                className={`w-full btn-primary ${analyzing || !selectedFile ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {analyzing ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    Analyzing Shot...
                  </div>
                ) : (
                  'Analyze Cricket Shot'
                )}
              </motion.button>
              
              {!selectedFile && uploadedFiles.length > 0 && (
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 text-center">
                  Please upload a video file to analyze cricket shots
                </p>
              )}
            </motion.div>
          )}
        </motion.div>
      )}

      {/* Video Preview */}
      {videoPreview && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="card p-6 mb-8"
        >
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center">
            <MapPin className="h-5 w-5 text-green-600 dark:text-green-400 mr-2" />
            Video Preview
          </h3>
          
          <div className="aspect-video bg-black rounded-lg overflow-hidden">
            <video
              src={videoPreview}
              controls
              className="w-full h-full object-contain"
            />
          </div>
          
          <div className="mt-4 text-sm text-gray-600 dark:text-gray-400">
            <p>Selected file: {selectedFile?.name}</p>
            <p>Size: {selectedFile ? formatFileSize(selectedFile.size) : 'N/A'}</p>
          </div>
        </motion.div>
      )}

      {/* Analysis Progress */}
      {analyzing && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card p-8 mb-8 text-center"
        >
          <div className="flex flex-col items-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-primary-600 mb-4"></div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">Analyzing Cricket Shot</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">Our AI is processing your video...</p>
            <div className="flex items-center space-x-6 text-sm text-gray-500 dark:text-gray-400">
              <div className="flex items-center">
                <Target className="h-4 w-4 mr-1" />
                Detecting poses
              </div>
              <div className="flex items-center">
                <Clock className="h-4 w-4 mr-1" />
                Analyzing technique
              </div>
              <div className="flex items-center">
                <CheckCircle className="h-4 w-4 mr-1" />
                Classifying shot
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Analysis Results */}
      {analysisResult && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card p-8 mb-8"
        >
          <div className="text-center mb-8">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">Analysis Complete!</h2>
            <p className="text-gray-600 dark:text-gray-400">Here are the results from your cricket shot analysis</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="text-center p-4 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
              <Target className="h-8 w-8 text-primary-600 dark:text-primary-400 mx-auto mb-2" />
              <h3 className="font-semibold text-primary-900 dark:text-primary-200">Shot Type</h3>
              <p className="text-lg font-bold text-primary-700 dark:text-primary-300">{analysisResult.predictedShot}</p>
            </div>
            
            <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <CheckCircle className="h-8 w-8 text-green-600 dark:text-green-400 mx-auto mb-2" />
              <h3 className="font-semibold text-green-900 dark:text-green-200">Confidence</h3>
              <p className="text-lg font-bold text-green-700 dark:text-green-300">
                {(analysisResult.confidence * 100).toFixed(1)}%
              </p>
            </div>
            
            <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <div className="h-8 w-8 bg-blue-600 dark:bg-blue-500 rounded mx-auto mb-2 flex items-center justify-center">
                <span className="text-white font-bold text-sm">KP</span>
              </div>
              <h3 className="font-semibold text-blue-900 dark:text-blue-200">Keypoints</h3>
              <p className="text-lg font-bold text-blue-700 dark:text-blue-300">{analysisResult.keypointsDetected}</p>
            </div>
            
            <div className="text-center p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
              <Clock className="h-8 w-8 text-purple-600 dark:text-purple-400 mx-auto mb-2" />
              <h3 className="font-semibold text-purple-900 dark:text-purple-200">Process Time</h3>
              <p className="text-lg font-bold text-purple-700 dark:text-purple-300">{analysisResult.processingTime}</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => navigate('/results')}
              className="flex-1 btn-primary"
            >
              View in Results
            </motion.button>
            
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                setUploadedFiles([]);
                setSelectedFile(null);
                setVideoPreview(null);
                setAnalysisResult(null);
              }}
              className="flex-1 bg-gray-600 hover:bg-gray-700 dark:bg-gray-500 dark:hover:bg-gray-600 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200"
            >
              Analyze Another
            </motion.button>
          </div>
        </motion.div>
      )}

      {/* Tips */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.6 }}
        className="mt-8"
      >
        <div className="bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-700 rounded-lg p-6">
          <h4 className="font-semibold text-primary-900 dark:text-primary-200 mb-3">📝 Upload Tips</h4>
          <ul className="space-y-2 text-sm text-primary-800 dark:text-primary-300">
            <li>• Record videos in good lighting for better analysis</li>
            <li>• Include the full batting stance and follow-through</li>
            <li>• Multiple angles provide more detailed insights</li>
            <li>• Supported formats: MP4, MOV, AVI, JPG, PNG</li>
          </ul>
        </div>
      </motion.div>
    </div>
  );
}

export default Upload;