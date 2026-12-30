import http from 'k6/http';
import { check, sleep } from 'k6';

// Run against single node (:8080) or Nginx 2-node cluster (:8088):
//   k6 run -e BASE_URL=http://localhost:8088 loadtest/chat-load-test.js
export const options = {
  stages: [
    { duration: '15s', target: 20 },
    { duration: '30s', target: 50 },
    { duration: '15s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<250'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8088';

export default function () {
  const res = http.get(`${BASE_URL}/api/organizations/apex-jee`);
  check(res, {
    'status is 200': (r) => r.status === 200,
    'has slug': (r) => r.json('slug') === 'apex-jee',
  });
  sleep(0.2);
}
