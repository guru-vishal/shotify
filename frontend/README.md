# � Shotify: AI-Powered Cricket Shot Recognition System

Shotify is a comprehensive cricket performance analysis platform that uses artificial intelligence to analyze cricket batting techniques and provide detailed insights. The frontend is built with React + Vite and provides a modern, responsive interface for cricket shot analysis.

## ✨ Features

- **🔐 Authentication System** - Secure login with beautiful animations
- **📊 Performance Dashboard** - Overview of cricket statistics and metrics
- **📤 Upload Section** - Drag & drop interface for session files
- **📈 Results Analysis** - Detailed performance metrics and trends
- **🎨 Green Theme** - Cricket-inspired design with smooth animations
- **📱 Responsive Design** - Works perfectly on all devices
- **⚡ Fast Performance** - Built with Vite for lightning-fast development

## 🚀 Getting Started

### Prerequisites

- Node.js (version 18 or higher)
- npm or yarn package manager

### Installation

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Start the development server**
   ```bash
   npm run dev
   ```

3. **Open your browser**
   Navigate to `http://localhost:5173/`

### Login Credentials


## 🛠️ Technology Stack

- **Frontend Framework**: React 18
- **Build Tool**: Vite
- **Styling**: TailwindCSS
- **Animations**: Framer Motion
- **Routing**: React Router Dom
- **Icons**: Lucide React
- **Development**: ESLint for code quality

## 📁 Project Structure

```
shotify/
├── src/
│   ├── components/          # Reusable UI components
│   │   └── Navbar.jsx      # Navigation component
│   ├── context/            # React context providers
│   │   └── AuthContext.jsx # Authentication context
│   ├── pages/              # Application pages
│   │   ├── Login.jsx       # Login page
│   │   ├── Dashboard.jsx   # Main dashboard
│   │   ├── Upload.jsx      # File upload interface
│   │   └── Results.jsx     # Analytics and results
│   ├── App.jsx             # Main application component
│   ├── main.jsx            # Application entry point
│   └── index.css           # Global styles with TailwindCSS
├── public/                 # Static assets
├── .github/                # GitHub configuration
├── package.json            # Dependencies and scripts
├── tailwind.config.js      # TailwindCSS configuration
├── postcss.config.js       # PostCSS configuration
└── vite.config.js          # Vite configuration
```

## 🎨 Design System

### Color Palette
- **Primary Green**: Custom green shades (primary-50 to primary-950)
- **Secondary Green**: Lime green accents (secondary-50 to secondary-900)
- **Background**: Gradient from primary-50 via white to secondary-50

### Animations
- **Fade In**: Smooth opacity transitions
- **Slide Up/Left/Right**: Directional slide animations
- **Bounce In**: Elastic entry animations
- **Pulse Green**: Pulsing green glow effect
- **Scale Hover**: Interactive hover scaling

## 📱 Pages Overview

### 🔐 Login Page
- Clean, centered login form
- Cricket-themed branding
- Animated icons and form elements
Please use real account credentials. Demo credential support has been removed; ensure the backend is running and accounts are created via the signup flow.

### 📊 Dashboard
- Performance statistics cards
- Quick action buttons
- Recent activity timeline
- Animated metric displays

### 📤 Upload Page
- Drag & drop file interface
- File type validation
- Upload progress indicators
- File management system

### 📈 Results Page
- Interactive performance charts
- Filtering and time period selection
- Session history table
- Export and sharing options

## 🔧 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## 🌱 Development Guidelines

### Adding New Features
1. Create components in the `src/components/` directory
2. Add pages in the `src/pages/` directory
3. Use the established color scheme and animation patterns
4. Follow the responsive design principles

### Styling Guidelines
- Use TailwindCSS utility classes
- Leverage the custom color palette (primary/secondary)
- Apply consistent animations using custom CSS classes
- Ensure responsive design with mobile-first approach

## 🎯 Future Enhancements

- [ ] Real API integration
- [ ] User registration functionality
- [ ] Advanced cricket analytics
- [ ] Social sharing features
- [ ] Mobile app development
- [ ] Real-time collaboration
- [ ] Video analysis tools
- [ ] Performance coaching AI

---

**Happy Cricket Analysis! 🏏**
