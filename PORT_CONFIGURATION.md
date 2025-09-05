# Port Configuration Summary

## 🚀 Port Settings

The AI Backend has been configured with the following port settings:

### Development Environment
- **Port**: 3501
- **Command**: `npm run start:dev`
- **URL**: http://localhost:3501
- **Swagger UI**: http://localhost:3501/api/docs

### Production Environment
- **Port**: 6100
- **Command**: `npm run start:prod`
- **URL**: http://localhost:6100
- **Swagger UI**: http://localhost:6100/api/docs

## 📁 Files Updated

### Configuration Files
- `env.example` - Updated default port to 3501
- `env.production` - Created with production port 6100
- `src/main.ts` - Updated default port fallback to 3501
- `package.json` - Updated scripts to use correct ports

### Docker Configuration
- `Dockerfile` - Exposes port 6100 for production
- `docker-compose.yml` - Exposes both ports (3501 and 6100)
- `docker-compose.dev.yml` - Development setup on port 3501
- `docker-compose.prod.yml` - Production setup on port 6100

### Documentation
- `README.md` - Updated all examples and URLs
- `frontend-guides/react-integration.md` - Updated API URLs
- `frontend-guides/vue-integration.md` - Updated API URLs

## 🔧 Environment Variables

### Development (.env)
```env
PORT=3501
CORS_ORIGIN=http://localhost:3501,http://localhost:5173
```

### Production (.env.production)
```env
PORT=6100
CORS_ORIGIN=https://yourdomain.com,https://www.yourdomain.com
```

## 🐳 Docker Commands

### Development
```bash
# Using docker-compose.dev.yml
docker-compose -f docker-compose.dev.yml up --build

# Using main docker-compose.yml with dev profile
docker-compose --profile dev up --build
```

### Production
```bash
# Using docker-compose.prod.yml
docker-compose -f docker-compose.prod.yml up --build

# Using main docker-compose.yml
docker-compose up --build
```

## 🌐 Frontend Integration

### React
```typescript
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3501/api/v1';
```

### Vue.js
```typescript
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3501/api/v1';
```

## 🔍 Health Checks

### Development
```bash
curl http://localhost:3501/api/v1/health
```

### Production
```bash
curl http://localhost:6100/api/v1/health
```

## 📝 Notes

1. **CORS Configuration**: Make sure to update CORS_ORIGIN in your environment files to match your frontend URLs
2. **Docker**: The main docker-compose.yml exposes both ports for flexibility
3. **Health Checks**: Docker health checks are configured for the production port (6100)
4. **Frontend**: Update your frontend environment variables to point to the correct backend port
5. **Load Balancers**: If using a load balancer, configure it to route to the appropriate port based on environment

## 🚨 Important

- Always use the correct port for your environment
- Update frontend applications to use the new port configuration
- Ensure CORS settings allow connections from your frontend applications
- Test both development and production configurations before deployment
