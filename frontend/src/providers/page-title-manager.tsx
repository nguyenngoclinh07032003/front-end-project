import { useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router';
import { formatPageTitle, getPageInfo } from '@/config/page-titles';

/**
 * Global component mounted inside BrowserRouter that automatically sets
 * the document title whenever the URL route changes.
 */
export function PageTitleManager() {
  const { pathname } = useLocation();
  const pageInfo = getPageInfo(pathname);
  const fullTitle = formatPageTitle(pageInfo.title);

  useEffect(() => {
    document.title = fullTitle;
  }, [fullTitle]);

  return (
    <Helmet>
      <title>{fullTitle}</title>
    </Helmet>
  );
}
