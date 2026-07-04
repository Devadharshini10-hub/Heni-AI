import './globals.css';
import AIBuddy from '../components/AIBuddy';
import ParticleField from '../components/ParticleField';

export const metadata = {
  title: 'HeniAI Workspace',
  description: 'AI workspace — multi-module GenAI platform',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <div className="app-bg" aria-hidden="true" />
        <ParticleField />
        {children}
        <AIBuddy />
      </body>
    </html>
  );
}
