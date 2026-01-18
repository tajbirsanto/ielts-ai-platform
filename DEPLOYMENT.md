# 🚀 Deployment Guide - IELTS AI Platform

This guide will walk you through deploying your IELTS AI Platform to production.

## Overview

- **Backend**: Render (Free tier available)
- **Frontend**: Vercel (Free tier available)
- **Database**: Supabase (already configured)

---

## Step 1: Push to GitHub

First, push your code to GitHub:

```bash
cd "c:\Users\tajal\Desktop\Projects\New folder\ielts-ai-platform"

# Initialize git if not already done
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit - IELTS AI Platform"

# Create a new repository on GitHub, then:
git remote add origin https://github.com/YOUR_USERNAME/ielts-ai-platform.git
git branch -M main
git push -u origin main
```

---

## Step 2: Deploy Backend to Render

### 2.1 Create Render Account
1. Go to [render.com](https://render.com)
2. Sign up with GitHub

### 2.2 Create New Web Service
1. Click **"New +"** → **"Web Service"**
2. Connect your GitHub account and select `ielts-ai-platform` repository
3. Configure:
   - **Name**: `ielts-ai-backend`
   - **Root Directory**: `backend`
   - **Environment**: `Python 3`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Plan**: Free

### 2.3 Add Environment Variables
In the Render dashboard, add these environment variables:

| Key | Value |
|-----|-------|
| `SUPABASE_URL` | `https://vzodlgziwsztiucwvozl.supabase.co` |
| `SUPABASE_KEY` | Your Supabase anon key |
| `JWT_SECRET_KEY` | Generate: `openssl rand -hex 32` |
| `GROQ_API_KEY` | Your Groq API key |
| `FRONTEND_URL` | (Add after Vercel deploy) |

### 2.4 Deploy
Click **"Create Web Service"** and wait for deployment (~5-10 minutes)

**Your backend URL will be**: `https://ielts-ai-backend.onrender.com`

### 2.5 Verify Backend
Test the health endpoint:
```bash
curl https://ielts-ai-backend.onrender.com/health
```

---

## Step 3: Deploy Frontend to Vercel

### 3.1 Create Vercel Account
1. Go to [vercel.com](https://vercel.com)
2. Sign up with GitHub

### 3.2 Import Project
1. Click **"Add New..."** → **"Project"**
2. Import your `ielts-ai-platform` repository
3. Configure:
   - **Framework Preset**: Next.js (auto-detected)
   - **Root Directory**: Click "Edit" and select `frontend`

### 3.3 Add Environment Variables
Before deploying, add these environment variables:

| Key | Value |
|-----|-------|
| `NEXT_PUBLIC_API_URL` | `https://ielts-ai-backend.onrender.com` |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://vzodlgziwsztiucwvozl.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon key |

### 3.4 Deploy
Click **"Deploy"** and wait (~2-3 minutes)

**Your frontend URL will be**: `https://ielts-ai-platform.vercel.app`

---

## Step 4: Update CORS on Render

Go back to Render dashboard and update/add:

| Key | Value |
|-----|-------|
| `FRONTEND_URL` | `https://your-app-name.vercel.app` |

The service will automatically redeploy.

---

## Step 5: Test Your Deployment

### Quick Test Checklist:
1. ✅ Visit your Vercel URL
2. ✅ Register a new account
3. ✅ Login with your credentials
4. ✅ View the dashboard
5. ✅ Start a writing test
6. ✅ Submit and see AI feedback

---

## Troubleshooting

### "Failed to fetch" error
- Check that `NEXT_PUBLIC_API_URL` is correct in Vercel
- Check that `FRONTEND_URL` is correct in Render
- Verify backend is running: `curl YOUR_RENDER_URL/health`

### Backend returns 500 error
- Check Render logs for Python errors
- Verify all environment variables are set correctly

### CORS errors
- Make sure `FRONTEND_URL` in Render matches your Vercel URL exactly
- Include `https://` in the URL

### Slow initial load
- Render free tier sleeps after 15 minutes of inactivity
- First request after sleep takes ~30 seconds
- Consider upgrading to paid tier for production

---

## Custom Domain (Optional)

### Vercel Custom Domain
1. Go to Project Settings → Domains
2. Add your domain
3. Update DNS records as instructed

### Render Custom Domain
1. Go to Service Settings → Custom Domains
2. Add your domain
3. Update DNS records as instructed

**Remember**: Update `FRONTEND_URL` in Render if you use a custom domain!

---

## Maintenance

### Updating the App
1. Make changes locally
2. `git add .`
3. `git commit -m "Your changes"`
4. `git push`
5. Both Vercel and Render will auto-deploy

### Viewing Logs
- **Render**: Dashboard → Your Service → Logs
- **Vercel**: Dashboard → Your Project → Deployments → Logs

---

## Cost Estimate

| Service | Plan | Cost |
|---------|------|------|
| Render | Free | $0/month |
| Vercel | Hobby | $0/month |
| Supabase | Free | $0/month |
| Groq | Free tier | $0/month |

**Total**: Free for development and light usage!

For production with more users, consider:
- Render Starter ($7/month) - No sleep, faster
- Vercel Pro ($20/month) - More bandwidth
- Supabase Pro ($25/month) - More storage/requests
