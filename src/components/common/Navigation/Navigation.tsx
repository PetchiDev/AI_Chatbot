import { Link, useLocation } from '@tanstack/react-router';
import { Bot, Mail, ShoppingBag } from 'lucide-react';
import { USE_CASES } from '@/config/constants';
import { Button } from '@/components/common/Button/Button';

export const Navigation = () => {
  const location = useLocation();
  const currentPath = location.pathname;

  const useCaseItems = [
    {
      id: USE_CASES.LEAD_QUALIFICATION.ID,
      title: USE_CASES.LEAD_QUALIFICATION.TITLE,
      icon: Bot,
      path: '/lead-qualification',
    },
    {
      id: USE_CASES.EMAIL_CAMPAIGN.ID,
      title: USE_CASES.EMAIL_CAMPAIGN.TITLE,
      icon: Mail,
      path: '/email-campaign',
    },
    {
      id: USE_CASES.PRODUCT_RECOMMENDATION.ID,
      title: USE_CASES.PRODUCT_RECOMMENDATION.TITLE,
      icon: ShoppingBag,
      path: '/product-recommendation',
    },
  ];

  return (
    <nav className="w-full bg-gray-900/80 backdrop-blur-xl border-b border-gray-800">
      <div className="max-w-7xl mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <Link to="/" className="text-xl font-bold text-indigo-400">
            AI Business Suite
          </Link>
          <div className="flex gap-2">
            {useCaseItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentPath === item.path;
              
              return (
                <Link key={item.id} to={item.path}>
                  <Button
                    variant={isActive ? 'default' : 'ghost'}
                    size="sm"
                    className="flex items-center gap-2"
                  >
                    <Icon className="w-4 h-4" />
                    <span className="hidden md:inline">{item.title}</span>
                  </Button>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
};

