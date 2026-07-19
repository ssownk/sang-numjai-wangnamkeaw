// Service Worker สำหรับ "จัดทำกราฟแสงนำใจ วังน้ำเขียว"
// หน้าที่: ให้เปิดใช้งานได้แม้ไม่มีอินเทอร์เน็ต หลังจากเปิดใช้งานครั้งแรกสำเร็จไปแล้ว 1 ครั้ง
// สำคัญ: service worker ทำงานได้เฉพาะตอนเปิดผ่าน http:// หรือ https:// เท่านั้น
//        (เปิดไฟล์ index.html ตรงๆ แบบ file:// จะไม่มีผลอะไร แต่ก็ไม่ error)

const CACHE_VERSION = 'v1';
const CACHE_NAME = `sang-numjai-wnk-${CACHE_VERSION}`;

const PRECACHE_URLS = [
    './',
    './index.html',
    './manifest.json',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-maskable-512.png',
    'https://cdn.tailwindcss.com',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
    'https://cdn.jsdelivr.net/npm/chart.js',
    'https://cdn.jsdelivr.net/npm/chartjs-plugin-datalabels@2.2.0',
    'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',
    'https://cdn.jsdelivr.net/npm/dom-to-image-more@3.4.4/dist/dom-to-image-more.min.js',
    'https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,300;0,400;0,600;0,700;0,800;1,400&family=Kanit:ital,wght@0,300;0,450;0,600;0,700;1,400&family=Mitr:wght@300;450;600&family=Inter:wght@300;400;550;700&display=swap'
];

// ติดตั้ง: พยายามดึงทุกไฟล์มาเก็บไว้ล่วงหน้า — ใช้ allSettled แทน addAll
// เพื่อไม่ให้ทั้งชุดล้มเหลว ถ้ามีไฟล์ใดไฟล์หนึ่งโหลดไม่สำเร็จชั่วคราว
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(async (cache) => {
            await Promise.allSettled(
                PRECACHE_URLS.map((url) =>
                    fetch(url, { mode: 'cors' })
                        .then((res) => cache.put(url, res))
                        .catch(() => fetch(url, { mode: 'no-cors' }).then((res) => cache.put(url, res)).catch(() => {}))
                )
            );
        }).then(() => self.skipWaiting())
    );
});

// เปิดใช้งาน: ลบแคชเวอร์ชันเก่าทิ้ง
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
        ).then(() => self.clients.claim())
    );
});

// ดึงข้อมูล: cache-first แล้วอัปเดตแคชเบื้องหลังเมื่อมีเน็ต (stale-while-revalidate)
self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;

    event.respondWith(
        caches.match(event.request).then((cached) => {
            const networkFetch = fetch(event.request)
                .then((res) => {
                    if (res && (res.ok || res.type === 'opaque')) {
                        const resClone = res.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, resClone));
                    }
                    return res;
                })
                .catch(() => cached); // ไม่มีเน็ต -> ใช้ของที่แคชไว้ (ถ้ามี)

            return cached || networkFetch;
        })
    );
});
