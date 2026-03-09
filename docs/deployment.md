# Deploying MedRep to the Public Web

MedRep is currently configured for a local tactical environment. To transition it to the public web for collective EMS intelligence, follow these steps.

## Recommended Hosting: Railway.app
Since the system uses JSON-based intelligence storage, **Railway** is recommended. It provides persistent volumes, ensuring your "Staff Archives" aren't lost when the server restarts.

### 1. Backend Deployment (The "Intelligence Hub")
1. Connect your GitHub repository to [Railway.app](https://railway.app/).
2. Add a **Node.js** service.
3. **Environment Variables**:
   - `PORT`: `5000`
   - `JWT_SECRET`: (Set a long, random string)
4. **Volumes**:
   - Create a volume and mount it to `/app/server/data`. This ensures your personnel and reports data are persistent.

### 2. Frontend Deployment (The "Tactical Interface")
The frontend can be hosted on **Vercel**, **Netlify**, or even served directly by the backend server.

**Option A: Vercel/Netlify (Recommended for Speed)**
1. Connect the same repository.
2. Set the build command to `npm run build`.
3. Set the output directory to `dist`.
4. **Environment Variables**:
   - `VITE_API_BASE_URL`: (The URL of your Railway backend, e.g., `https://medrep-production.up.railway.app`)

### 3. Preparation Steps (Executed by Antigravity)
- [ ] Create `src/config.js` to manage dynamic API URLs.
- [ ] Update `AuthContext.jsx`, `storage.js`, etc., to use the new config.
- [ ] (Optional) Update `server/index.js` to serve static files if a combined deployment is desired.

---
*MedRep | Trifinity EMS Deployment Protocols*
