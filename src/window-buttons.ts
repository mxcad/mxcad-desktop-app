// 自绘窗口三钮：官方桌面分支同型——header 标题行右上角功能按钮组之后，
// 追加 最小化/最大化(还原)/关闭 三个 mdi 按钮（$mdi-window-minimize/restore/maximize/close），
// 点击经 MxCadHost.winControl 回落主进程。不使用原生 WCO，与官方截图排布一致。
import type { WinControlAction } from "@common/ipc";

// 与官方一致的 mdi 图标路径（按图标名索引，与 WinControlAction 名不直接对应）
const ICONS: Record<"minimize" | "maximize" | "restore" | "close", string> = {
  minimize: "M20,14H4V10H20V14Z",
  maximize: "M4,4H20A2,2 0 0,1 22,6V18A2,2 0 0,1 20,20H4A2,2 0 0,1 2,18V6A2,2 0 0,1 4,4M6,8V18H18V8H6Z",
  restore: "M4,8H8V4H20V16H16V20H4V8M10,18H18V10H10V18M20,2H8A2,2 0 0,0 6,4V16A2,2 0 0,0 8,18H20A2,2 0 0,0 22,16V4A2,2 0 0,0 20,2Z",
  close: "M13.46,12L19,17.54V19H17.54L12,13.46L6.46,19H5V17.54L10.54,12L5,6.46V5H6.46L12,10.54L17.54,5H19V6.46L13.46,12Z",
};

// hover 与 mxcad-app 原生 v-btn--icon 完全同参（实测）：38×38 圆形，
// overlay 用 currentColor（跟随主题前景），opacity 0 -> var(--v-hover-opacity)=.2，过渡 .2s
const STYLE = `
.mx-shell-winbtns { display:flex; align-items:center; -webkit-app-region:no-drag; }
.mx-shell-winbtn { position:relative; width:38px; height:38px; display:flex; align-items:center; justify-content:center;
  color:inherit; cursor:pointer; border-radius:50%; }  /* color:inherit 跟随 header 主题色（明暗切换自动同步） */
.mx-shell-winbtn::before { content:""; position:absolute; inset:0; border-radius:inherit;
  background:currentColor; opacity:0; transition:opacity .2s ease-in-out; }
.mx-shell-winbtn:hover::before { opacity:var(--v-hover-opacity,0.2); }
`;

function svgIcon(path: string): SVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "18");
  svg.setAttribute("height", "18");
  svg.setAttribute("fill", "currentColor");
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  p.setAttribute("d", path);
  svg.appendChild(p);
  return svg;
}

/** 找到标题行右端的功能按钮组（header 内 top 行、最靠右的小 d-flex 容器） */
function findTopRightGroup(box: HTMLElement): HTMLElement | null {
  let best: HTMLElement | null = null;
  for (const d of Array.from(box.querySelectorAll("div"))) {
    const r = d.getBoundingClientRect();
    if (r.top >= 50 || r.width < 60 || r.width > 400) continue;
    if (!d.className.includes("d-flex")) continue;
    if (d.querySelector(".mx-title")) continue; // 跳过标题+拖拽主区
    if (!best || r.right > best.getBoundingClientRect().right) best = d;
  }
  return best;
}

function makeButton(title: string, cls: string): HTMLElement {
  const b = document.createElement("div");
  b.className = "mx-shell-winbtn " + cls;
  b.title = title;
  return b;
}

function inject(box: HTMLElement): void {
  const group = findTopRightGroup(box);
  if (!group || group.querySelector(".mx-shell-winbtns")) return;

  const wrap = document.createElement("div");
  wrap.className = "mx-shell-winbtns";

  const minBtn = makeButton("最小化", "mx-shell-winbtn-min");
  minBtn.appendChild(svgIcon(ICONS.minimize));
  minBtn.onclick = () => void window.MxCadHost?.winControl("minimize");

  const maxBtn = makeButton("最大化", "mx-shell-winbtn-max");
  let maxSvg = svgIcon(ICONS.maximize);
  maxBtn.appendChild(maxSvg);
  const setMaxIcon = (maximized: boolean): void => {
    const next = svgIcon(maximized ? ICONS.restore : ICONS.maximize);
    maxBtn.replaceChild(next, maxSvg);
    maxSvg = next;
    maxBtn.title = maximized ? "还原" : "最大化";
  };
  maxBtn.onclick = async () => {
    const maximized = await window.MxCadHost?.winControl("max-toggle");
    if (typeof maximized === "boolean") setMaxIcon(maximized);
  };

  const closeBtn = makeButton("关闭", "mx-shell-winbtn-close");
  closeBtn.appendChild(svgIcon(ICONS.close));
  closeBtn.onclick = () => void window.MxCadHost?.winControl("close");

  wrap.append(minBtn, maxBtn, closeBtn);
  group.appendChild(wrap);

  // 主进程最大化状态变化（含拖拽区双击最大化）-> 图标同步
  window.MxCadHost?.onWinState((maximized) => setMaxIcon(maximized));
}

/** header 挂载后注入；若被 mxcad-app 重渲染顶掉则自动补回 */
export function setupWindowButtons(): void {
  if (!document.querySelector("#mx-shell-winbtn-style")) {
    const st = document.createElement("style");
    st.id = "mx-shell-winbtn-style";
    st.textContent = STYLE;
    document.head.appendChild(st);
  }
  const tryInject = (): boolean => {
    const box = document.querySelector<HTMLElement>(".mxcad-app .mx-herder-top-box");
    if (!box) return false;
    inject(box);
    return !!box.querySelector(".mx-shell-winbtns");
  };
  if (tryInject()) {
    // 已注入：守着重渲染（主题切换等可能重建按钮组）
    const box = document.querySelector<HTMLElement>(".mxcad-app .mx-herder-top-box")!;
    const mo = new MutationObserver(() => {
      if (!box.querySelector(".mx-shell-winbtns")) inject(box);
    });
    mo.observe(box, { childList: true, subtree: true });
  } else {
    const mo = new MutationObserver(() => {
      if (tryInject()) mo.disconnect();
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }
}
