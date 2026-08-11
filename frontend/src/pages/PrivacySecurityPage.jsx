import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Shield, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const privacySections = [
  {
    icon: <Shield size={22} />,
    title: 'Privacy',
    text: 'NextCut uses your profile, booking, and salon preference information only to create appointments, show booking history, and improve your salon experience. We do not sell your personal information.',
  },
  {
    icon: <Lock size={22} />,
    title: 'Security',
    text: 'Your account is protected with authentication cookies and encrypted passwords. Never share your password or session access with anyone claiming to manage bookings on your behalf.',
  },
  {
    icon: <UserCheck size={22} />,
    title: 'Account Control',
    text: 'You can review your bookings from your profile and change your password from settings. Contact support if you believe your account or booking activity has been accessed without permission.',
  },
];

const PrivacySecurityPage = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth', { state: { from: '/privacy-security' } });
    }
  }, [user, loading, navigate]);

  if (loading || !user) return null;

  return (
    <div className="min-h-screen pt-28 pb-20 px-6 bg-[#fdfcfb] dark:bg-black">
      <div className="max-w-4xl mx-auto">
        <div className="mb-10">
          <p className="text-sm font-bold uppercase text-brand-primary mb-2">Account</p>
          <h1 className="text-4xl font-black mb-3">Privacy & Security</h1>
          <p className="text-gray-500 dark:text-gray-400 max-w-2xl">
            These terms explain how your NextCut customer account information is handled.
          </p>
        </div>

        <div className="grid gap-5">
          {privacySections.map((section) => (
            <section
              key={section.title}
              className="glass-card rounded-2xl p-6 flex gap-4"
            >
              <div className="w-12 h-12 rounded-xl bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
                {section.icon}
              </div>
              <div>
                <h2 className="text-xl font-black mb-2">{section.title}</h2>
                <p className="text-gray-600 dark:text-gray-300 leading-7">{section.text}</p>
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PrivacySecurityPage;
