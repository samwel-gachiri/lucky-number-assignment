# Lucky Number Assignment System

A beautiful, modern web application that assigns unique lucky numbers (1-12) to users worldwide. Built with React, TypeScript, and deployed on Vercel with zero cost.

## ✨ Features

- **Unique Number Assignment**: Each user gets a unique number from 1-12
- **Global Distribution**: Works for users anywhere in the world
- **Zero Cost Deployment**: Runs entirely on free tiers
- **Modern UI**: Beautiful, minimalistic, and responsive design
- **Real-time Updates**: Instant assignment with concurrency handling
- **Offline Support**: Graceful handling of network issues
- **Accessibility**: Full ARIA support and keyboard navigation

## 🚀 Live Demo

Visit the live application: [https://lucky-number-assignment.vercel.app](https://lucky-number-assignment.vercel.app)

## 🛠️ Technology Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for fast development and building
- **Tailwind CSS** for styling and animations
- **Modern CSS** with custom animations and responsive design

### Backend
- **Vercel Serverless Functions** for API endpoints
- **Vercel KV (Redis)** for data storage and concurrency handling
- **TypeScript** for type safety

### Deployment
- **Vercel** for hosting (free tier)
- **Global CDN** for worldwide performance
- **Automatic HTTPS** and custom domain support

## 📦 Installation

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Vercel account (free)

### Local Development

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/lucky-number-assignment.git
   cd lucky-number-assignment
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```
   
   Add your Vercel KV credentials to `.env.local`:
   ```
   KV_REST_API_URL=your_kv_rest_api_url
   KV_REST_API_TOKEN=your_kv_rest_api_token
   VITE_API_BASE_URL=http://localhost:3000
   ```

4. **Start development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to `http://localhost:3000`

## 🚀 Deployment

### Deploy to Vercel

1. **Install Vercel CLI**
   ```bash
   npm install -g vercel
   ```

2. **Login to Vercel**
   ```bash
   vercel login
   ```

3. **Set up Vercel KV**
   - Go to your Vercel dashboard
   - Create a new KV database
   - Copy the connection details

4. **Deploy**
   ```bash
   vercel
   ```

5. **Set environment variables**
   ```bash
   vercel env add KV_REST_API_URL
   vercel env add KV_REST_API_TOKEN
   ```

6. **Redeploy with environment variables**
   ```bash
   vercel --prod
   ```

### Alternative: Deploy via GitHub

1. **Push to GitHub**
   ```bash
   git add .
   git commit -m "Initial commit"
   git push origin main
   ```

2. **Connect to Vercel**
   - Go to [vercel.com](https://vercel.com)
   - Import your GitHub repository
   - Add environment variables in the dashboard
   - Deploy automatically

## 🏗️ Architecture

### System Overview
```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   User Browser  │───▶│  Vercel CDN      │───▶│  React App      │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                                         │
                                                         ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│  Vercel KV      │◀───│  Serverless API  │◀───│  API Calls      │
│  (Redis)        │    │  Functions       │    │                 │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

### API Endpoints

- `GET /api/assign-number?userId={id}` - Assign a unique number
- `GET /api/check-number/{userId}` - Check existing assignment
- `GET /api/status` - Get system status and availability

### Data Flow

1. **User visits the site**
2. **Browser fingerprinting** creates unique user ID
3. **Check for existing assignment** in localStorage and server
4. **Assign new number** if none exists
5. **Store assignment** in Redis and localStorage
6. **Display beautiful result** with animations

## 🧪 Testing

### Run Tests
```bash
# Unit tests
npm run test

# Coverage report
npm run test:coverage

# Watch mode
npm run test:watch
```

### Test Structure
- **Unit Tests**: Individual functions and components
- **Integration Tests**: API endpoints and data flow
- **End-to-End Tests**: Complete user journeys

## 🎨 Customization

### Styling
- Modify `src/index.css` for global styles
- Update `tailwind.config.js` for theme changes
- Customize animations in CSS and Tailwind config

### Configuration
- Adjust number range in `src/types/index.ts`
- Modify API timeouts in `src/services/api.ts`
- Update error messages in `src/utils/errorHandling.ts`

## 📊 Performance

### Metrics
- **First Contentful Paint**: < 1.5s
- **Largest Contentful Paint**: < 2.5s
- **Time to Interactive**: < 3.5s
- **Cumulative Layout Shift**: < 0.1

### Optimizations
- Code splitting and lazy loading
- Image optimization
- CDN distribution
- Efficient caching strategies

## 🔒 Security

### Implemented Measures
- **CORS** configuration for API endpoints
- **Rate limiting** to prevent abuse
- **Input validation** and sanitization
- **Security headers** (CSP, HSTS, etc.)
- **XSS protection** and content type validation

## 🌍 Browser Support

- **Chrome** 90+
- **Firefox** 88+
- **Safari** 14+
- **Edge** 90+
- **Mobile browsers** (iOS Safari, Chrome Mobile)

## 📱 Mobile Support

- **Responsive design** for all screen sizes
- **Touch-friendly** interactions
- **PWA ready** (can be installed on mobile)
- **Offline support** with service workers

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines
- Follow TypeScript best practices
- Write tests for new features
- Maintain accessibility standards
- Use semantic commit messages

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Vercel** for amazing free hosting
- **Tailwind CSS** for beautiful styling
- **React** team for the excellent framework
- **TypeScript** for type safety

## 📞 Support

- **Issues**: [GitHub Issues](https://github.com/yourusername/lucky-number-assignment/issues)
- **Discussions**: [GitHub Discussions](https://github.com/yourusername/lucky-number-assignment/discussions)
- **Email**: your.email@example.com

---

Made with ❤️ and deployed with zero cost on Vercel