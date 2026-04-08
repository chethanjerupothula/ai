import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.lovable.roiaix',
  appName: 'ROI AIX',
  webDir: 'dist',
  server: {
    url: "https://65e7e49b-5abf-4b2c-a6eb-d927b9cd3123.lovableproject.com?forceHideBadge=true",
    cleartext: true
  }
};

export default config;
