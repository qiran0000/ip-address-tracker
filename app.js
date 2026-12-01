"use strict";

/* ============================================================
   数据源（都不需要注册、不需要 API Key）
   - 地理信息：https://api.ip.sb/geoip  （免 key，支持 CORS）
   - 域名解析：https://dns.alidns.com/resolve（阿里 DoH，支持 CORS）
   ============================================================ */
const GEO_URL = "https://api.ip.sb/geoip";
const DOH_URL = "https://dns.alidns.com/resolve";

/* ============================================================
   DOM 引用：集中在一处，后面改结构只需要动这里
   ============================================================ */
const els = {
  form: document.querySelector(".search"),
  input: document.querySelector("#query"),
  ip: document.querySelector("#ip"),
  location: document.querySelector("#location"),
  timezone: document.querySelector("#timezone"),
  isp: document.querySelector("#isp"),
  map: document.querySelector("#map"),
};

/* ============================================================
   数据层
   ============================================================ */
function isIP(value) {
  return /^(?:\d{1,3}\.){3}\d{1,3}$/.test(value) || value.includes(":");
}

/** 域名 → 第一个 A 记录。浏览器不能自己解析域名，借公共 DoH 服务代劳 */
async function resolveDomain(domain) {
  const url = new URL(DOH_URL);
  url.searchParams.set("name", domain);
  url.searchParams.set("type", "A");

  const res = await fetch(url, { headers: { accept: "application/dns-json" } });
  const json = await res.json().catch(() => ({}));
  const answer = json.Answer?.find((r) => r.type === 1);

  if (!answer) throw new Error(`无法解析域名「${domain}」`);
  return answer.data;
}

/**
 * @param {string} query 空字符串 = 查询调用方自己的 IP
 */
async function lookup(query) {
  const q = query.trim();

  let target = q;
  if (q && !isIP(q)) {
    target = await resolveDomain(q); // 域名先换成 IP，再交给地理接口
  }

  const url = target ? `${GEO_URL}/${encodeURIComponent(target)}` : GEO_URL;
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(`查询失败（${res.status}）`);
  }
  if (!data.latitude && !data.longitude) {
    throw new Error("接口没有返回坐标");
  }
  return data;
}

/* ============================================================
   视图层
   ============================================================ */
/** 秒数偏移 → "UTC+08:00"，和设计稿写法一致，且自带夏令时 */
function formatOffset(seconds) {
  if (typeof seconds !== "number") return "--";
  const sign = seconds >= 0 ? "+" : "-";
  const abs = Math.abs(seconds);
  const hh = String(Math.floor(abs / 3600)).padStart(2, "0");
  const mm = String(Math.floor((abs % 3600) / 60)).padStart(2, "0");
  return `UTC${sign}${hh}:${mm}`;
}

function render(data) {
  els.ip.textContent = data.ip || "--";

  // ip.sb 没有邮编，这里就只拼城市 + 省份
  const place = [data.city, data.region].filter(Boolean).join(", ");
  els.location.textContent = place || "--";

  els.timezone.textContent = formatOffset(data.offset);
  els.isp.textContent = data.isp || data.organization || "--";

  moveTo(Number(data.latitude), Number(data.longitude));
}

function showError(message) {
  els.location.textContent = "查询失败，请重试";
  console.error("[ip-tracker]", message);
}

/* ============================================================
   地图层
   ============================================================ */
let map = null;
let marker = null;

/** 图标必须在 Leaflet 存在时才创建，否则 CDN 挂掉会连带整个脚本报错 */
function markerIcon() {
  return L.icon({
    iconUrl: "images/icon-location.svg",
    iconSize: [46, 56],
    iconAnchor: [23, 56], // 图标的尖端对着坐标点，不是图标中心
  });
}

function initMap() {
  // Leaflet 没加载成功时只跳过地图，文字信息照常显示
  if (typeof L === "undefined") {
    console.warn("[ip-tracker] Leaflet 未加载，已跳过地图初始化");
    return;
  }

  map = L.map(els.map, { zoomControl: false }).setView([20, 0], 2);

  /* 瓦片源：OpenStreetMap 和 CartoCDN 在部分网络下会整片超时，
     这里用 Esri 的 World Street Map（覆盖全球、WGS84 坐标、无需 key）。
     想要中文地图可以换高德：
     https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}
     —— 但高德用 GCJ-02 坐标系，标记点会整体偏移几百米。 */
  L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    {
      maxZoom: 19,
      subdomains: ["server"],
      attribution: "Tiles &copy; Esri",
    }
  ).addTo(map);

  // 设计稿没有缩放控件，Leaflet 默认在左上，这里挪到右下
  L.control.zoom({ position: "bottomright" }).addTo(map);
}

function moveTo(lat, lng) {
  if (!map || !Number.isFinite(lat) || !Number.isFinite(lng)) return;

  if (!marker) {
    marker = L.marker([lat, lng], { icon: markerIcon() }).addTo(map);
  } else {
    marker.setLatLng([lat, lng]);
  }
  // 不要重建地图，flyTo 才会有平滑过渡
  map.flyTo([lat, lng], 13, { duration: 1.2 });
}

/* ============================================================
   事件绑定与启动
   ============================================================ */
/* ============================================================
   事件绑定与启动
   ============================================================ */

/* 首屏查哪个 IP：
   - 固定示例 IP，不显示访客自己的公网 IP（改成 "" 就恢复成"显示你自己的 IP"）
   - 选 223.5.5.5 的原因：城市、坐标、时区三者一致，不会出现"写着山景城、
     标记却落在堪萨斯"这种数据和地图打架的情况
   - 若 URL 带 ?query=xxx，则优先用 URL 里的值，刷新后结果不会丢 */
const DEFAULT_QUERY = "223.5.5.5";

/* 每次搜索分配一个序号，只有最新一次的结果被允许渲染，
   否则先发出的慢请求（比如首屏那次）会覆盖掉后发出的搜索 */
let requestSeq = 0;

async function search(query) {
  const id = ++requestSeq;
  try {
    const data = await lookup(query);
    if (id !== requestSeq) return; // 已经有更新的搜索发出，这份结果作废
    render(data);
  } catch (err) {
    if (id !== requestSeq) return;
    showError(err.message);
  }
}

els.form.addEventListener("submit", (event) => {
  event.preventDefault(); // 少了这句，浏览器会把输入当 GET 参数提交、整页刷新
  const query = els.input.value.trim();
  if (!query) return;

  // 把查询写进地址栏：刷新和分享都能还原同一个结果
  history.replaceState(null, "", `?query=${encodeURIComponent(query)}`);
  search(query);
});

/* 地图初始化单独兜一层：它失败也不该拖垮已经绑好的搜索与首屏查询 */
try {
  initMap();
} catch (err) {
  console.error("[ip-tracker] 地图初始化失败", err);
}

const initialQuery = new URLSearchParams(location.search).get("query") || DEFAULT_QUERY;
search(initialQuery);
