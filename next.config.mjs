/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/auth/:path*',
        destination: `${process.env.AUTH_SERVICE_URL || 'http://localhost:8080'}/auth/:path*`,
      },
      {
        source: '/api/tasks/:path*',
        destination: `${process.env.TASK_SERVICE_URL || 'http://localhost:8081'}/tasks/:path*`,
      },
      {
        source: '/api/schedule/:path*',
        destination: `${process.env.SCHED_SERVICE_URL || 'http://localhost:8082'}/schedule/:path*`,
      },
      {
        source: '/api/timeline/:path*',
        destination: `${process.env.TIME_SERVICE_URL || 'http://localhost:8083'}/timeline/:path*`,
      },
      {
        source: '/api/study/:path*',
        destination: `${process.env.STUDY_SERVICE_URL || 'http://localhost:8084'}/study/:path*`,
      },
    ];
  },
};

export default nextConfig;
