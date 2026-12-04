export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'BookBridge API',
    version: '1.0.0',
    description:
      'RESTful API v1 for BookBridge (Donate. Share. Educate.) — book donations, search, requests, real-time chat, notifications, wanted board, and admin moderation.',
  },
  servers: [{ url: '/api/v1', description: 'API v1' }],
  components: {
    securitySchemes: {
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'bb_access',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'VALIDATION_ERROR' },
              message: { type: 'string' },
              details: { type: 'object' },
            },
          },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: { summary: 'Service & DB health check', tags: ['Health'], responses: { 200: { description: 'OK' } } },
    },
    '/auth/register': {
      post: { summary: 'Register new member account', tags: ['Auth'], responses: { 201: { description: 'Created' }, 409: { description: 'Email exists' } } },
    },
    '/auth/login': {
      post: { summary: 'Sign in with email and password', tags: ['Auth'], responses: { 200: { description: 'Authenticated' }, 401: { description: 'Invalid credentials' } } },
    },
    '/auth/refresh': {
      post: { summary: 'Rotate JWT access & refresh cookies', tags: ['Auth'], responses: { 200: { description: 'Refreshed' } } },
    },
    '/auth/logout': {
      post: { summary: 'Clear auth cookies', tags: ['Auth'], responses: { 200: { description: 'Signed out' } } },
    },
    '/auth/me': {
      get: { summary: 'Get authenticated user profile', tags: ['Auth'], security: [{ cookieAuth: [] }], responses: { 200: { description: 'User object' } } },
    },
    '/auth/verify-email': {
      post: { summary: 'Verify email token', tags: ['Auth'], responses: { 200: { description: 'Verified' } } },
    },
    '/auth/forgot-password': {
      post: { summary: 'Send password reset email', tags: ['Auth'], responses: { 200: { description: 'Email queued' } } },
    },
    '/auth/reset-password': {
      post: { summary: 'Reset password with token', tags: ['Auth'], responses: { 200: { description: 'Password reset' } } },
    },
    '/users/me': {
      get: { summary: 'Get own profile & verification status', tags: ['Users'], security: [{ cookieAuth: [] }], responses: { 200: { description: 'Profile' } } },
      patch: { summary: 'Update profile fields', tags: ['Users'], security: [{ cookieAuth: [] }], responses: { 200: { description: 'Updated' } } },
      delete: { summary: 'Delete & anonymize own account', tags: ['Users'], security: [{ cookieAuth: [] }], responses: { 200: { description: 'Deleted' } } },
    },
    '/users/me/ngo-verifications': {
      get: { summary: 'List own NGO verification requests', tags: ['Users'], security: [{ cookieAuth: [] }], responses: { 200: { description: 'List' } } },
      post: { summary: 'Submit NGO document for verification', tags: ['Users'], security: [{ cookieAuth: [] }], responses: { 201: { description: 'Submitted' } } },
    },
    '/books': {
      get: { summary: 'Search & filter books (FTS + nearest location)', tags: ['Books'], responses: { 200: { description: 'Paginated books' } } },
      post: { summary: 'Create book donation listing (max 5 photos)', tags: ['Books'], security: [{ cookieAuth: [] }], responses: { 201: { description: 'Created' } } },
    },
    '/books/home': {
      get: { summary: 'Home feed & platform impact counters', tags: ['Books'], responses: { 200: { description: 'Feed' } } },
    },
    '/books/lookup': {
      get: { summary: 'ISBN / title autofill via Open Library & Google Books', tags: ['Books'], responses: { 200: { description: 'Suggestions' } } },
    },
    '/books/mine': {
      get: { summary: 'Donor dashboard stats & listings', tags: ['Books'], security: [{ cookieAuth: [] }], responses: { 200: { description: 'Dashboard' } } },
    },
    '/books/{idOrSlug}': {
      get: { summary: 'Get public book detail by ID or slug', tags: ['Books'], responses: { 200: { description: 'Book detail' } } },
    },
    '/requests': {
      post: { summary: 'Request a donated book', tags: ['Requests'], security: [{ cookieAuth: [] }], responses: { 201: { description: 'Requested' } } },
    },
    '/requests/mine': {
      get: { summary: 'List requests sent by current user', tags: ['Requests'], security: [{ cookieAuth: [] }], responses: { 200: { description: 'Sent requests' } } },
    },
    '/requests/incoming': {
      get: { summary: 'List incoming requests for donor listings', tags: ['Requests'], security: [{ cookieAuth: [] }], responses: { 200: { description: 'Incoming requests' } } },
    },
    '/requests/{id}/respond': {
      patch: { summary: 'Approve or decline a request (auto-declines others)', tags: ['Requests'], security: [{ cookieAuth: [] }], responses: { 200: { description: 'Updated' } } },
    },
    '/requests/{id}/confirm-handover': {
      patch: { summary: 'Dual-party handover confirmation', tags: ['Requests'], security: [{ cookieAuth: [] }], responses: { 200: { description: 'Confirmed' } } },
    },
    '/donations/history': {
      get: { summary: 'Donation & receipt history', tags: ['Donations'], security: [{ cookieAuth: [] }], responses: { 200: { description: 'History' } } },
    },
    '/donations/{id}/reviews': {
      post: { summary: 'Rate & review completed donation', tags: ['Donations'], security: [{ cookieAuth: [] }], responses: { 201: { description: 'Reviewed' } } },
    },
    '/wanted': {
      get: { summary: 'Browse wanted books board', tags: ['Wanted'], responses: { 200: { description: 'Posts' } } },
      post: { summary: 'Create wanted book post', tags: ['Wanted'], security: [{ cookieAuth: [] }], responses: { 201: { description: 'Created' } } },
    },
    '/chat/conversations': {
      get: { summary: 'List user chat conversations', tags: ['Chat'], security: [{ cookieAuth: [] }], responses: { 200: { description: 'Conversations' } } },
      post: { summary: 'Start or resume direct conversation', tags: ['Chat'], security: [{ cookieAuth: [] }], responses: { 200: { description: 'Conversation' } } },
    },
    '/notifications': {
      get: { summary: 'List in-app notifications', tags: ['Notifications'], security: [{ cookieAuth: [] }], responses: { 200: { description: 'Notifications' } } },
    },
    '/reports': {
      post: { summary: 'Report a listing, user, or wanted post', tags: ['Safety'], security: [{ cookieAuth: [] }], responses: { 201: { description: 'Reported' } } },
    },
    '/blocks/{userId}': {
      post: { summary: 'Block a user', tags: ['Safety'], security: [{ cookieAuth: [] }], responses: { 201: { description: 'Blocked' } } },
      delete: { summary: 'Unblock a user', tags: ['Safety'], security: [{ cookieAuth: [] }], responses: { 200: { description: 'Unblocked' } } },
    },
    '/admin/analytics': {
      get: { summary: 'Platform analytics & top cities/categories', tags: ['Admin'], security: [{ cookieAuth: [] }], responses: { 200: { description: 'Analytics' } } },
    },
    '/admin/ngo-verifications': {
      get: { summary: 'List NGO verification requests', tags: ['Admin'], security: [{ cookieAuth: [] }], responses: { 200: { description: 'List' } } },
    },
    '/admin/audit-logs': {
      get: { summary: 'View admin audit trail', tags: ['Admin'], security: [{ cookieAuth: [] }], responses: { 200: { description: 'Audit logs' } } },
    },
  },
};
