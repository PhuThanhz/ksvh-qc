import basicSsl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type Plugin } from 'vite'

function serviceWorkerVersionPlugin(): Plugin {
  return {
    name: 'sw-version-plugin',
    closeBundle() {
      const swDistPath = fileURLToPath(new URL('./dist/sw.js', import.meta.url))
      if (fs.existsSync(swDistPath)) {
        const buildId = Date.now().toString()
        let content = fs.readFileSync(swDistPath, 'utf-8')
        content = content.replace(/__BUILD_ID__/g, buildId)
        fs.writeFileSync(swDistPath, content, 'utf-8')
      }
    },
  }
}

// Thẻ og:image cần URL tuyệt đối. Đổi tên miền: đặt biến PUBLIC_SITE_URL khi build.
function siteUrlPlugin(): Plugin {
  const siteUrl = (process.env.PUBLIC_SITE_URL || 'https://leargasenergy.com:8443').replace(/\/+$/, '')
  return {
    name: 'site-url-plugin',
    transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', siteUrl),
  }
}

// CSS nằm trong <head> sẽ chặn cả màn chờ. Chuyển xuống sau #root: logo hiện ngay, còn script vẫn đợi CSS xong mới chạy.
function splashFirstPlugin(): Plugin {
  return {
    name: 'splash-first-plugin',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const links = html.match(/[ \t]*<link rel="stylesheet"[^>]*>\n?/g) ?? []
        return links.reduce((out, link) => out.replace(link, ''), html).replace('</body>', `${links.join('')}  </body>`)
      },
    },
  }
}

// HTTPS bắt buộc để điện thoại cho phép dùng GPS và camera.
// Chạy `npm run dev` rồi mở https://<IP-máy-tính>:5273 trên điện thoại cùng mạng Wi-Fi.
// Chỉ dev trên máy tính: `npm run dev:http` (localhost vẫn được dùng GPS/camera, không cần HTTPS).
export default defineConfig(({ mode }) => {
  const useHttps = process.env.DEV_HTTP !== '1' && mode !== 'http'
  return {
    plugins: [
      react(),
      serviceWorkerVersionPlugin(),
      siteUrlPlugin(),
      splashFirstPlugin(),
      ...(useHttps ? [basicSsl()] : []),
    ],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      host: true,
      port: 5273,
      strictPort: true, // cố định cổng vì S3_PUBLIC_ENDPOINT phụ thuộc vào nó
      proxy: {
        // API Spring Boot: trình duyệt chỉ gọi cùng origin → không cần CORS.
        '/api': { target: 'http://localhost:8088', changeOrigin: true },
        // Upload ảnh lên MinIO qua presigned URL. Giữ nguyên Host (changeOrigin: false)
        // để khớp chữ ký; backend cần S3_PUBLIC_ENDPOINT=https://<IP-máy-tính>:5273.
        '/ksvh-qc': { target: 'http://localhost:9000', changeOrigin: false },
      },
    },
    build: {
      chunkSizeWarningLimit: 1500,
      rollupOptions: {
        output: {
          // Chỉ gom lõi React (gần như không đổi giữa các bản nên trình duyệt giữ lại được).
          // antd, antd-mobile, echarts… để Vite tự chia theo trang dùng: mở app không phải tải cả thư viện.
          manualChunks(id) {
            if (/node_modules\/(react|react-dom|react-router|scheduler)\//.test(id)) return 'vendor-react'
            if (/node_modules\/@tanstack\//.test(id)) return 'vendor-query'
            return undefined
          },
        },
      },
    },
  }
})
