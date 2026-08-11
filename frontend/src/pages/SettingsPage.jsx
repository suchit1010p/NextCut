import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, KeyRound, Loader2, Moon, Sun } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { changePassword } from '../services/authService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const SettingsPage = () => {
  const { user, loading } = useAuth();
  const { isDarkMode, setThemeMode } = useTheme();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth', { state: { from: '/settings' } });
    }
  }, [user, loading, navigate]);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setMessage('');
    setError('');
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');

    if (form.newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }

    if (form.newPassword !== form.confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    try {
      setSaving(true);
      await changePassword(form.currentPassword, form.newPassword);
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setMessage('Password changed successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to change password.');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !user) return null;

  const passwordType = showPassword ? 'text' : 'password';

  return (
    <div className="min-h-screen pt-28 pb-20 px-6 bg-[#fdfcfb] dark:bg-black">
      <div className="max-w-4xl mx-auto">
        <div className="mb-10">
          <p className="text-sm font-bold uppercase text-brand-primary mb-2">Profile</p>
          <h1 className="text-4xl font-black mb-3">Settings</h1>
          <p className="text-gray-500 dark:text-gray-400">Manage your password and display preference.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="glass-card rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-brand-primary/10 text-brand-primary flex items-center justify-center">
                <KeyRound size={22} />
              </div>
              <div>
                <h2 className="text-xl font-black">Change Password</h2>
                <p className="text-sm text-gray-500">Update your account password.</p>
              </div>
            </div>

            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <input
                type={passwordType}
                value={form.currentPassword}
                onChange={(event) => updateField('currentPassword', event.target.value)}
                placeholder="Current password"
                className="input-field"
                required
              />
              <input
                type={passwordType}
                value={form.newPassword}
                onChange={(event) => updateField('newPassword', event.target.value)}
                placeholder="New password"
                className="input-field"
                required
              />
              <input
                type={passwordType}
                value={form.confirmPassword}
                onChange={(event) => updateField('confirmPassword', event.target.value)}
                placeholder="Confirm new password"
                className="input-field"
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                className="flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-brand-primary transition-colors"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                <span>{showPassword ? 'Hide passwords' : 'Show passwords'}</span>
              </button>

              {error && <p className="text-sm font-bold text-red-500">{error}</p>}
              {message && <p className="text-sm font-bold text-green-600">{message}</p>}

              <button
                type="submit"
                disabled={saving}
                className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {saving && <Loader2 size={18} className="animate-spin" />}
                <span>Save Password</span>
              </button>
            </form>
          </section>

          <section className="glass-card rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-brand-primary/10 text-brand-primary flex items-center justify-center">
                {isDarkMode ? <Moon size={22} /> : <Sun size={22} />}
              </div>
              <div>
                <h2 className="text-xl font-black">Black & White Theme</h2>
                <p className="text-sm text-gray-500">Switch between bright and dark mode.</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setThemeMode('light')}
                className={`h-28 rounded-2xl border-2 p-4 text-left transition-all ${
                  !isDarkMode
                    ? 'border-brand-primary bg-white shadow-lg shadow-brand-primary/10'
                    : 'border-gray-200 bg-white hover:border-brand-primary/40'
                }`}
              >
                <Sun className="mb-3 text-yellow-500" size={22} />
                <p className="font-black text-black">White</p>
                <p className="text-xs text-gray-500">Light theme</p>
              </button>
              <button
                type="button"
                onClick={() => setThemeMode('dark')}
                className={`h-28 rounded-2xl border-2 p-4 text-left transition-all ${
                  isDarkMode
                    ? 'border-brand-primary bg-black shadow-lg shadow-brand-primary/10'
                    : 'border-gray-800 bg-black hover:border-brand-primary/40'
                }`}
              >
                <Moon className="mb-3 text-brand-primary" size={22} />
                <p className="font-black text-white">Black</p>
                <p className="text-xs text-gray-400">Dark theme</p>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
