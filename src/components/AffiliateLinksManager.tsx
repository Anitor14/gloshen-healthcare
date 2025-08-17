import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { Copy, Share2, QrCode, Eye, Users, TrendingUp, ExternalLink } from 'lucide-react';
import { affiliateLinkService } from '../services/affiliateLinkService';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';

interface AffiliateStats {
  totalClicks: number;
  totalSignups: number;
  conversionRate: number;
  recentActivity: Array<{
    date: string;
    type: 'click' | 'signup';
    userAgent?: string;
    email?: string;
  }>;
}

const AffiliateLinksManager: React.FC = () => {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const [affiliateLink, setAffiliateLink] = useState<string>('');
  const [shortCode, setShortCode] = useState<string>('');
  const [qrCodeData, setQrCodeData] = useState<string>('');
  const [stats, setStats] = useState<AffiliateStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [showQR, setShowQR] = useState(false);

  useEffect(() => {
    if (user?.uin) {
      generateAffiliateLink();
      loadStats();
    }
  }, [user?.uin]);

  const generateAffiliateLink = async () => {
    if (!user?.uin) return;

    try {
      setLoading(true);
      const baseUrl = window.location.origin + '/signup';
      const link = affiliateLinkService.generateAffiliateLink(user.uin, baseUrl);
      const code = await affiliateLinkService.generateShortCode(user.uin);
      const qrData = affiliateLinkService.generateQRCodeData(link);

      setAffiliateLink(link);
      setShortCode(code);
      setQrCodeData(qrData);
    } catch (error) {
      console.error('Failed to generate affiliate link:', error);
      toast.error('Failed to generate affiliate link');
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    if (!user?.uin) return;

    try {
      const affiliateStats = await affiliateLinkService.getAffiliateStats(user.uin);
      setStats(affiliateStats);
    } catch (error) {
      console.error('Failed to load affiliate stats:', error);
    }
  };

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${type} copied to clipboard!`);
    } catch (error) {
      toast.error('Failed to copy to clipboard');
    }
  };

  const shareLink = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join Glohsen-Olawumi Platform',
          text: 'Join me on the Glohsen-Olawumi platform and start earning!',
          url: affiliateLink
        });
      } catch (error) {
        console.error('Failed to share:', error);
      }
    } else {
      copyToClipboard(affiliateLink, 'Affiliate link');
    }
  };

  const openPreview = () => {
    window.open(affiliateLink, '_blank');
  };

  if (!user?.uin) {
    return (
      <div className={`p-6 rounded-lg border ${
        isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
      }`}>
        <p className={isDark ? 'text-gray-300' : 'text-gray-600'}>
          You need a UIN to generate affiliate links. Complete your profile to get started.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className={`p-6 rounded-lg border ${
        isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
      }`}>
        <h2 className={`text-2xl font-bold mb-2 ${
          isDark ? 'text-white' : 'text-gray-900'
        }`}>
          Affiliate Links Manager
        </h2>
        <p className={isDark ? 'text-gray-300' : 'text-gray-600'}>
          Generate and manage your affiliate links to earn commissions from referrals.
        </p>
      </div>

      {/* Affiliate Link Generation */}
      <div className={`p-6 rounded-lg border ${
        isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
      }`}>
        <h3 className={`text-lg font-semibold mb-4 ${
          isDark ? 'text-white' : 'text-gray-900'
        }`}>
          Your Affiliate Link
        </h3>

        {loading ? (
          <div className="animate-pulse space-y-4">
            <div className={`h-4 rounded ${
              isDark ? 'bg-gray-700' : 'bg-gray-200'
            }`}></div>
            <div className={`h-10 rounded ${
              isDark ? 'bg-gray-700' : 'bg-gray-200'
            }`}></div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Full Link */}
            <div>
              <label className={`block text-sm font-medium mb-2 ${
                isDark ? 'text-gray-300' : 'text-gray-700'
              }`}>
                Full Affiliate Link
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={affiliateLink}
                  readOnly
                  className={`flex-1 px-3 py-2 border rounded-md text-sm ${
                    isDark 
                      ? 'bg-gray-700 border-gray-600 text-white' 
                      : 'bg-gray-50 border-gray-300 text-gray-900'
                  }`}
                />
                <button
                  onClick={() => copyToClipboard(affiliateLink, 'Affiliate link')}
                  className={`px-3 py-2 border rounded-md hover:bg-opacity-80 transition-colors ${
                    isDark
                      ? 'bg-blue-600 border-blue-600 text-white hover:bg-blue-700'
                      : 'bg-blue-600 border-blue-600 text-white hover:bg-blue-700'
                  }`}
                >
                  <Copy className="w-4 h-4" />
                </button>
                <button
                  onClick={shareLink}
                  className={`px-3 py-2 border rounded-md hover:bg-opacity-80 transition-colors ${
                    isDark
                      ? 'bg-green-600 border-green-600 text-white hover:bg-green-700'
                      : 'bg-green-600 border-green-600 text-white hover:bg-green-700'
                  }`}
                >
                  <Share2 className="w-4 h-4" />
                </button>
                <button
                  onClick={openPreview}
                  className={`px-3 py-2 border rounded-md hover:bg-opacity-80 transition-colors ${
                    isDark
                      ? 'bg-purple-600 border-purple-600 text-white hover:bg-purple-700'
                      : 'bg-purple-600 border-purple-600 text-white hover:bg-purple-700'
                  }`}
                >
                  <ExternalLink className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Short Code */}
            <div>
              <label className={`block text-sm font-medium mb-2 ${
                isDark ? 'text-gray-300' : 'text-gray-700'
              }`}>
                Short Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={shortCode}
                  readOnly
                  className={`flex-1 px-3 py-2 border rounded-md text-sm ${
                    isDark 
                      ? 'bg-gray-700 border-gray-600 text-white' 
                      : 'bg-gray-50 border-gray-300 text-gray-900'
                  }`}
                />
                <button
                  onClick={() => copyToClipboard(shortCode, 'Short code')}
                  className={`px-3 py-2 border rounded-md hover:bg-opacity-80 transition-colors ${
                    isDark
                      ? 'bg-blue-600 border-blue-600 text-white hover:bg-blue-700'
                      : 'bg-blue-600 border-blue-600 text-white hover:bg-blue-700'
                  }`}
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* QR Code */}
            <div>
              <button
                onClick={() => setShowQR(!showQR)}
                className={`flex items-center gap-2 px-4 py-2 border rounded-md hover:bg-opacity-80 transition-colors ${
                  isDark
                    ? 'bg-gray-700 border-gray-600 text-white hover:bg-gray-600'
                    : 'bg-gray-100 border-gray-300 text-gray-900 hover:bg-gray-200'
                }`}
              >
                <QrCode className="w-4 h-4" />
                {showQR ? 'Hide QR Code' : 'Show QR Code'}
              </button>
              
              {showQR && (
                <div className="mt-4 p-4 border rounded-md text-center">
                  <div className={`inline-block p-4 rounded-lg ${
                    isDark ? 'bg-white' : 'bg-white'
                  }`}>
                    <img 
                      src={qrCodeData} 
                      alt="QR Code for affiliate link"
                      className="w-48 h-48 mx-auto"
                    />
                  </div>
                  <p className={`mt-2 text-sm ${
                    isDark ? 'text-gray-300' : 'text-gray-600'
                  }`}>
                    Scan this QR code to access your affiliate link
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Statistics */}
      {stats && (
        <div className={`p-6 rounded-lg border ${
          isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
        }`}>
          <h3 className={`text-lg font-semibold mb-4 ${
            isDark ? 'text-white' : 'text-gray-900'
          }`}>
            Affiliate Statistics
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className={`p-4 rounded-lg border ${
              isDark ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'
            }`}>
              <div className="flex items-center gap-2 mb-2">
                <Eye className={`w-5 h-5 ${
                  isDark ? 'text-blue-400' : 'text-blue-600'
                }`} />
                <span className={`font-medium ${
                  isDark ? 'text-white' : 'text-gray-900'
                }`}>
                  Total Clicks
                </span>
              </div>
              <p className={`text-2xl font-bold ${
                isDark ? 'text-blue-400' : 'text-blue-600'
              }`}>
                {stats.totalClicks.toLocaleString()}
              </p>
            </div>

            <div className={`p-4 rounded-lg border ${
              isDark ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'
            }`}>
              <div className="flex items-center gap-2 mb-2">
                <Users className={`w-5 h-5 ${
                  isDark ? 'text-green-400' : 'text-green-600'
                }`} />
                <span className={`font-medium ${
                  isDark ? 'text-white' : 'text-gray-900'
                }`}>
                  Total Signups
                </span>
              </div>
              <p className={`text-2xl font-bold ${
                isDark ? 'text-green-400' : 'text-green-600'
              }`}>
                {stats.totalSignups.toLocaleString()}
              </p>
            </div>

            <div className={`p-4 rounded-lg border ${
              isDark ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'
            }`}>
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className={`w-5 h-5 ${
                  isDark ? 'text-purple-400' : 'text-purple-600'
                }`} />
                <span className={`font-medium ${
                  isDark ? 'text-white' : 'text-gray-900'
                }`}>
                  Conversion Rate
                </span>
              </div>
              <p className={`text-2xl font-bold ${
                isDark ? 'text-purple-400' : 'text-purple-600'
              }`}>
                {stats.conversionRate.toFixed(1)}%
              </p>
            </div>
          </div>

          {/* Recent Activity */}
          {stats.recentActivity.length > 0 && (
            <div>
              <h4 className={`font-medium mb-3 ${
                isDark ? 'text-white' : 'text-gray-900'
              }`}>
                Recent Activity
              </h4>
              <div className="space-y-2">
                {stats.recentActivity.slice(0, 5).map((activity, index) => (
                  <div key={index} className={`flex items-center justify-between p-3 rounded-md ${
                    isDark ? 'bg-gray-700' : 'bg-gray-50'
                  }`}>
                    <div className="flex items-center gap-3">
                      {activity.type === 'click' ? (
                        <Eye className={`w-4 h-4 ${
                          isDark ? 'text-blue-400' : 'text-blue-600'
                        }`} />
                      ) : (
                        <Users className={`w-4 h-4 ${
                          isDark ? 'text-green-400' : 'text-green-600'
                        }`} />
                      )}
                      <span className={`capitalize ${
                        isDark ? 'text-white' : 'text-gray-900'
                      }`}>
                        {activity.type}
                      </span>
                      {activity.email && (
                        <span className={`text-sm ${
                          isDark ? 'text-gray-300' : 'text-gray-600'
                        }`}>
                          ({activity.email})
                        </span>
                      )}
                    </div>
                    <span className={`text-sm ${
                      isDark ? 'text-gray-400' : 'text-gray-500'
                    }`}>
                      {new Date(activity.date).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AffiliateLinksManager;