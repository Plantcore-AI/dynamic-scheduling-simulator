import type { Metadata } from 'next';
import '../styles/globals.css';

export const metadata: Metadata = {
  title: '动态排产仿真器',
  description: 'Dynamic Scheduling & Rush Order Simulator demo',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
