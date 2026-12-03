// ecosystem.config.cjs - Zero-cost 24/7 Process Manager (npm install -g pm2)
module.exports = {
  apps: [
    {
      name: "enterprise-crm",
      script: "dist/server.cjs",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      env: {
        NODE_ENV: "production",
        PORT: 3000
      }
    }
  ]
};
