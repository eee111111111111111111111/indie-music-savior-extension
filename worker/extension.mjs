import { curationPath } from '../shared/curation.mjs';
import worker from './index.mjs';

export default {
  fetch(request, env) {
    if (new URL(request.url).pathname !== curationPath) {
      return Response.json({ error: '找不到策展服務路徑。' }, {
        status: 404,
        headers: { 'Cache-Control': 'no-store' }
      });
    }
    return worker.fetch(request, env);
  }
};
