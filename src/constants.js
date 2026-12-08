/** Web app id from logged-in www.instagram.com (Polaris). */
export const IG_APP_ID = '936619743392459'
export const IG_ASBD_ID = '359341'
export const IG_ORIGIN = 'https://www.instagram.com'
export const CHROME_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

/** Relay doc_ids from www.instagram.com captures (comments 2026-12-01, profile grid 2026-12-08). They rotate. */
export const DOC_IDS = {
  popover: '39609627958651343',
  container: '28967752479583802',
  pagination: '29250323357962155',
  child: '29474154138887404',
  posts: '28799618243050172',
  postsPage: '29059488230420563',
}

export const FRIENDLY = {
  popover: 'PolarisClipsDesktopCommentsPopoverQuery',
  container: 'PolarisPostCommentsContainerQuery',
  pagination: 'PolarisPostCommentsPaginationQuery',
  child: 'PolarisPostChildCommentsQuery',
  posts: 'PolarisProfilePostsQuery',
  postsPage: 'PolarisProfilePostsTabContentQuery_connection',
}

export const RELAY_FLAGS = {
  __relay_internal__pv__PolarisIsMobileWebrelayprovider: false,
  __relay_internal__pv__PolarisLikedByAuthorBadgeEnabledrelayprovider: false,
  __relay_internal__pv__PolarisIsLoggedInrelayprovider: true,
  __relay_internal__pv__PolarisThreadsStyleCommentsEnabledrelayprovider: false,
  __relay_internal__pv__PolarisPinnedCommentsEnabledrelayprovider: false,
}

export const POST_RELAY_FLAGS = {
  __relay_internal__pv__PolarisProductTagIndicatorEnabledrelayprovider: true,
  __relay_internal__pv__PolarisLinksInMediaEnabledrelayprovider: false,
  __relay_internal__pv__PolarisMultiCaptionCarouselEnabledrelayprovider: true,
  __relay_internal__pv__PolarisShortDramaEnabledrelayprovider: true,
  __relay_internal__pv__PolarisSEOIsCrawlerrelayprovider: false,
  __relay_internal__pv__PolarisThreadsStyleCommentsEnabledrelayprovider: false,
  __relay_internal__pv__PolarisReelsRecoDebugOverlayEnabledrelayprovider: false,
}

export const SESSION_EXPIRED_MESSAGE = 'sessão Instagram expirada — recarregue o cookie'

export const PAGE_SIZE = 10
export const POST_PAGE_SIZE = 12
