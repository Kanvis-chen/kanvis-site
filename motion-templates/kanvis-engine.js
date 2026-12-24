// Kanvis Editorial Motion Renderer — Magazine Editorial Aesthetic
// Native HTML5 Canvas 2D implementation with zero external JS library dependencies.

(function () {
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (p, a, b) => clamp((p - a) / Math.max(1e-5, b - a));
  const expoOut = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(t)));
  const easeInOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const backOut = (t, s = 1.65) => { t = clamp(t) - 1; return 1 + (s + 1) * t * t * t + s * t * t; };

  const SANS = '"PingFang SC","Microsoft YaHei","Noto Sans SC",-apple-system,sans-serif';
  const SERIF = '"Songti SC","SimSun","Georgia",serif';
  const MONO = 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';

  // Kanvis Editorial Magazine Palette
  const C = {
    paper: "#F6F3EA",
    paper2: "#ECE7D9",
    ink: "#181816",
    muted: "#6B675E",
    rule: "rgba(24,24,22,0.14)",
    yellow: "#FFE600",
    red: "#D9381E",
    blue: "#1D4ED8",
    teal: "#0F766E",
    dark: "#161614",
    darkCard: "#22221F"
  };

  // Pre-rendered subtle procedural newsprint grain tile (100% code-generated)
  let grainPattern = null;
  function getGrain(ctx) {
    if (grainPattern) return grainPattern;
    const g = document.createElement("canvas");
    g.width = 128; g.height = 128;
    const gx = g.getContext("2d");
    const img = gx.createImageData(128, 128);
    let seed = 4219;
    for (let i = 0; i < img.data.length; i += 4) {
      seed = (seed * 16807) % 2147483647;
      const v = (seed % 255);
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v;
      img.data[i + 3] = 11; // ultra-subtle tactile paper grain
    }
    gx.putImageData(img, 0, 0);
    grainPattern = ctx.createPattern(g, "repeat");
    return grainPattern;
  }

  function rrect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function editorialBg(ctx, W, H, dark = false) {
    ctx.fillStyle = dark ? C.dark : C.paper;
    ctx.fillRect(0, 0, W, H);
    // Subtle magazine column grid
    ctx.strokeStyle = dark ? "rgba(255,255,255,0.045)" : "rgba(24,24,22,0.055)";
    ctx.lineWidth = 1;
    const step = 64;
    for (let x = step; x < W; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = step; y < H; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    // Tactile paper grain overlay
    ctx.fillStyle = getGrain(ctx);
    ctx.fillRect(0, 0, W, H);
    // Top editorial rule line
    ctx.fillStyle = dark ? "rgba(255,230,0,0.65)" : C.ink;
    ctx.fillRect(36, 76, W - 72, 2);
  }

  // Editorial paper card with signature hard offset print shadow
  function paperCard(ctx, x, y, w, h, opts = {}) {
    const { bg = "#FFFFFF", border = C.ink, shadow = true, r = 6, accentTop = null } = opts;
    ctx.save();
    if (shadow) {
      rrect(ctx, x + 8, y + 8, w, h, r);
      ctx.fillStyle = "rgba(24,24,22,0.14)";
      ctx.fill();
    }
    rrect(ctx, x, y, w, h, r);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.stroke();
    if (accentTop) {
      ctx.fillStyle = accentTop;
      ctx.fillRect(x + 1, y + 1, w - 2, 8);
    }
    ctx.restore();
  }

  function darkCard(ctx, x, y, w, h, accent = C.yellow) {
    ctx.save();
    rrect(ctx, x + 7, y + 7, w, h, 8);
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fill();
    rrect(ctx, x, y, w, h, 8);
    ctx.fillStyle = C.darkCard;
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // Signature Editorial Yellow highlighter marker bar behind text
  function editorialHighlight(ctx, x, y, w, h, prog = 1, color = C.yellow) {
    if (prog <= 0.01) return;
    ctx.save();
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * clamp(prog), h);
    ctx.restore();
  }

  function drawHost(ctx, hostImg, cx, bottomY, targetH, alpha = 1, dark = false) {
    if (!hostImg || !hostImg.complete || !hostImg.naturalWidth) return;
    const ratio = hostImg.naturalWidth / hostImg.naturalHeight;
    const h = targetH;
    const w = h * ratio;
    ctx.save();
    ctx.globalAlpha = clamp(alpha);
    ctx.shadowColor = dark ? "rgba(0,0,0,0.6)" : "rgba(24,24,22,0.22)";
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    ctx.drawImage(hostImg, cx - w / 2, bottomY - h, w, h);
    ctx.restore();
  }

  function drawHostCircle(ctx, hostImg, cx, cy, r, ring = C.yellow, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = clamp(alpha);
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = C.paper2; ctx.fill(); ctx.clip();
    if (hostImg && hostImg.complete && hostImg.naturalWidth) {
      const ratio = hostImg.naturalWidth / hostImg.naturalHeight;
      const h = r * 2.55, w = h * ratio;
      ctx.drawImage(hostImg, cx - w / 2, cy - r * 0.92, w, h);
    }
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = clamp(alpha);
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
    ctx.strokeStyle = ring; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }

  // Editorial Header Masthead
  function drawMasthead(ctx, W, shot, dark = false) {
    ctx.save();
    // Yellow tag pill for ID
    ctx.fillStyle = C.yellow;
    ctx.fillRect(36, 26, 84, 34);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.8;
    ctx.strokeRect(36, 26, 84, 34);
    ctx.fillStyle = C.ink;
    ctx.font = `900 16px ${MONO}`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(shot.id, 78, 44);

    // Shot title + category in magazine masthead
    ctx.fillStyle = dark ? "#F6F3EA" : C.ink;
    ctx.font = `900 20px ${SANS}`;
    ctx.textAlign = "left";
    ctx.fillText(shot.title, 134, 44);

    ctx.fillStyle = dark ? "#A8A29E" : C.muted;
    ctx.font = `700 13px ${MONO}`;
    ctx.textAlign = "right";
    ctx.fillText(`KANVIS EDITORIAL · ${shot.cat.toUpperCase()}`, W - 36, 44);
    ctx.restore();
  }

  function renderShot(ctx, W, H, shot, p, hostImg) {
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    const id = shot.id;
    let isDark = false;

    switch (id) {
      case "KV-01": { // 无限画布大运镜 — 编辑部杂志白板路径
        editorialBg(ctx, W, H, false);
        const nodes = [
          { x: 0, y: 0, fig: "FIG. 01", t: "输入口播逐字稿", s: "提炼语义节拍与情绪锚点", c: C.yellow },
          { x: 640, y: -120, fig: "FIG. 02", t: "编辑部结构排镜", s: "自动匹配视觉分镜与节奏", c: C.red },
          { x: 1280, y: 50, fig: "FIG. 03", t: "帧级导出成片", s: "字幕、图形、拟音一体成片", c: C.teal }
        ];
        let camX = 0, camY = 0, zoom = 0.72;
        if (p < 0.25) { const t = easeInOut(seg(p, 0, 0.25)); camX = lerp(640, 0, t); camY = lerp(-20, 0, t); zoom = lerp(0.55, 1.05, t); }
        else if (p < 0.58) { const t = easeInOut(seg(p, 0.28, 0.52)); camX = lerp(0, 640, t); camY = lerp(0, -120, t); zoom = 1.05; }
        else if (p < 0.85) { const t = easeInOut(seg(p, 0.58, 0.80)); camX = lerp(640, 1280, t); camY = lerp(-120, 50, t); zoom = 1.05; }
        else { const t = easeInOut(seg(p, 0.85, 1.0)); camX = lerp(1280, 640, t); camY = lerp(50, -20, t); zoom = lerp(1.05, 0.56, t); }

        ctx.save();
        ctx.translate(W / 2, H / 2 + 24);
        ctx.scale(zoom, zoom);
        ctx.translate(-camX, -camY);

        ctx.strokeStyle = C.ink; ctx.lineWidth = 3.5; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -p * 220;
        ctx.beginPath();
        ctx.moveTo(220, 0); ctx.bezierCurveTo(360, 0, 320, -120, 420, -120);
        ctx.moveTo(860, -120); ctx.bezierCurveTo(1000, -120, 960, 50, 1060, 50);
        ctx.stroke(); ctx.setLineDash([]);

        nodes.forEach((n, i) => {
          paperCard(ctx, n.x - 220, n.y - 115, 440, 230, { bg: "#FFFFFF", accentTop: n.c });
          ctx.fillStyle = C.muted; ctx.font = `800 15px ${MONO}`; ctx.textAlign = "left";
          ctx.fillText(n.fig, n.x - 188, n.y - 62);
          ctx.fillStyle = C.ink; ctx.font = `900 34px ${SANS}`;
          ctx.fillText(n.t, n.x - 188, n.y - 6);
          ctx.fillStyle = C.muted; ctx.font = `500 20px ${SANS}`;
          ctx.fillText(n.s, n.x - 188, n.y + 44);
        });
        ctx.restore();
        break;
      }

      case "KV-02": { // 推镜 / 拉镜景深
        editorialBg(ctx, W, H, false);
        const t = easeInOut(seg(p, 0.08, 0.86));
        ctx.save();
        ctx.translate(W / 2, H / 2); ctx.scale(lerp(1.0, 1.32, t), lerp(1.0, 1.32, t));
        ctx.fillStyle = "rgba(24,24,22,0.06)"; ctx.font = `900 220px ${SANS}`; ctx.textAlign = "center";
        ctx.fillText("深度聚焦", 0, 40);
        ctx.restore();
        ctx.save();
        ctx.translate(W * 0.62, H); ctx.scale(lerp(0.95, 1.12, t), lerp(0.95, 1.12, t));
        drawHost(ctx, hostImg, 0, 0, H * 0.82, 1, false);
        ctx.restore();
        const op = expoOut(seg(p, 0.2, 0.52));
        ctx.save(); ctx.globalAlpha = op;
        editorialHighlight(ctx, 78, H * 0.36, 380, 62, op);
        ctx.fillStyle = C.ink; ctx.font = `900 46px ${SANS}`; ctx.textAlign = "left";
        ctx.fillText("纪录片级空间推进", 88, H * 0.36 + 46);
        ctx.fillStyle = C.muted; ctx.font = `700 18px ${MONO}`;
        ctx.fillText("DOLLY ZOOM · EDITORIAL DEPTH", 88, H * 0.36 - 18);
        ctx.restore();
        break;
      }

      case "KV-03": { // 金句重点急推
        editorialBg(ctx, W, H, false);
        const punch = p < 0.24 ? 0 : p < 0.72 ? expoOut(seg(p, 0.24, 0.36)) : 1 - easeInOut(seg(p, 0.72, 0.92));
        ctx.save();
        ctx.translate(W / 2, H * 0.58); ctx.scale(1 + punch * 0.22, 1 + punch * 0.22);
        drawHost(ctx, hostImg, 0, H * 0.42, H * 0.82, 1, false);
        ctx.restore();
        if (punch > 0.04) {
          ctx.save(); ctx.globalAlpha = punch;
          paperCard(ctx, (W - 680) / 2, H * 0.72, 680, 92, { bg: C.yellow, border: C.ink, r: 4 });
          ctx.fillStyle = C.ink; ctx.font = `900 40px ${SANS}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText("真正拉开差距的是视觉叙事", W / 2, H * 0.72 + 46);
          ctx.restore();
        }
        break;
      }

      case "KV-04": { // 呼吸感缓推 — 杂志剪报特写
        editorialBg(ctx, W, H, false);
        const sc = lerp(1.0, 1.08, p);
        ctx.save();
        ctx.translate(W / 2 + lerp(-14, 14, p), H / 2 + 22); ctx.scale(sc, sc);
        paperCard(ctx, -460, -240, 920, 480, { bg: "#FFFFFF", accentTop: C.yellow });
        ctx.fillStyle = C.muted; ctx.font = `800 15px ${MONO}`; ctx.textAlign = "left";
        ctx.fillText("KANVIS WEEKLY · ISSUE 04 · KEN BURNS", -415, -184);
        ctx.fillStyle = C.ink; ctx.font = `900 48px ${SANS}`;
        ctx.fillText("静态图文也能保持呼吸感", -415, -112);
        ctx.fillStyle = C.rule; ctx.fillRect(-415, -82, 830, 2);
        for (let i = 0; i < 4; i++) {
          const bx = -415 + i * 212;
          paperCard(ctx, bx, -50, 194, 240, { bg: C.paper, shadow: false });
          ctx.fillStyle = [C.ink, C.red, C.blue, C.teal][i];
          ctx.fillRect(bx + 22, 100 - i * 22, 150, 56 + i * 22);
          ctx.fillStyle = C.ink; ctx.font = `800 20px ${SANS}`;
          ctx.fillText(["01 选题", "02 叙事", "03 图解", "04 复盘"][i], bx + 22, -10);
        }
        ctx.restore();
        break;
      }

      case "KV-05": { // 路径跟随平移 — 报刊时间轴
        editorialBg(ctx, W, H, false);
        const stops = [
          { y: "2024", t: "单点工具期", d: "逐个提示词反复试错" },
          { y: "2025", t: "工作流期", d: "串联选题、剪辑与分发" },
          { y: "2026", t: "系统复利期", d: "知识库驱动全自动产线" }
        ];
        const idxF = p < 0.33 ? 0 : p < 0.66 ? easeInOut(seg(p, 0.33, 0.5)) : 1 + easeInOut(seg(p, 0.66, 0.84));
        ctx.save();
        ctx.translate(W / 2 - idxF * 520, H / 2 + 24);
        ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-240, 170); ctx.lineTo(1280, 170); ctx.stroke();
        stops.forEach((s, i) => {
          const dist = Math.abs(i - idxF);
          ctx.save();
          ctx.translate(i * 520, 0);
          ctx.scale(lerp(1.05, 0.9, clamp(dist)), lerp(1.05, 0.9, clamp(dist)));
          ctx.globalAlpha = lerp(1, 0.38, clamp(dist));
          paperCard(ctx, -210, -145, 420, 260, { bg: "#FFFFFF", accentTop: dist < 0.35 ? C.yellow : C.paper2 });
          ctx.fillStyle = C.red; ctx.font = `900 40px ${MONO}`; ctx.textAlign = "left";
          ctx.fillText(s.y, -176, -78);
          ctx.fillStyle = C.ink; ctx.font = `900 34px ${SANS}`;
          ctx.fillText(s.t, -176, -18);
          ctx.fillStyle = C.muted; ctx.font = `500 21px ${SANS}`;
          ctx.fillText(s.d, -176, 42);
          ctx.restore();
          ctx.beginPath(); ctx.arc(i * 520, 170, dist < 0.35 ? 14 : 8, 0, Math.PI * 2);
          ctx.fillStyle = dist < 0.35 ? C.yellow : C.ink; ctx.fill();
          ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5; ctx.stroke();
        });
        ctx.restore();
        break;
      }

      case "KV-06": { // 高速甩镜转场 — 黄黑杂志撞色切页
        const t = seg(p, 0.36, 0.56);
        const slide = expoOut(t);
        const blurAmt = Math.sin(t * Math.PI) * 16;
        isDark = slide > 0.5;
        ctx.save();
        if (blurAmt > 0.5) ctx.filter = `blur(${blurAmt.toFixed(1)}px)`;
        ctx.save(); ctx.translate(-slide * W, 0);
        editorialBg(ctx, W, H, false);
        ctx.fillStyle = C.ink; ctx.font = `900 72px ${SANS}`; ctx.textAlign = "center";
        ctx.fillText("旧逻辑 · 靠体力硬肝", W / 2, H / 2 + 20);
        ctx.restore();
        ctx.save(); ctx.translate((1 - slide) * W, 0);
        editorialBg(ctx, W, H, true);
        editorialHighlight(ctx, W / 2 - 350, H / 2 - 58, 700, 96, 1);
        ctx.fillStyle = C.ink; ctx.font = `900 64px ${SANS}`; ctx.textAlign = "center";
        ctx.fillText("新范式 · 靠系统提效", W / 2, H / 2 + 12);
        ctx.restore();
        ctx.restore();
        break;
      }

      case "KV-07": { // 多层视差滚动
        editorialBg(ctx, W, H, false);
        const shift = (p - 0.5) * 140;
        ctx.save(); ctx.translate(-shift * 0.25, 0);
        ctx.fillStyle = "rgba(24,24,22,0.07)"; ctx.font = `900 185px ${MONO}`; ctx.textAlign = "center";
        ctx.fillText("EDITORIAL", W / 2, H * 0.48);
        ctx.restore();
        ctx.save(); ctx.translate(-shift * 0.72, 0);
        paperCard(ctx, 110, 210, 320, 156, { bg: "#FFFFFF", accentTop: C.yellow });
        ctx.fillStyle = C.ink; ctx.font = `900 24px ${SANS}`; ctx.textAlign = "left";
        ctx.fillText("中景资料卡 · 1.0x", 140, 272);
        ctx.fillStyle = C.muted; ctx.font = `500 18px ${SANS}`;
        ctx.fillText("纸媒叠层营造真实景深", 140, 314);
        paperCard(ctx, W - 430, 290, 320, 156, { bg: "#FFFFFF", accentTop: C.red });
        ctx.fillStyle = C.ink; ctx.font = `900 24px ${SANS}`;
        ctx.fillText("前景标注卡 · 1.4x", W - 400, 352);
        ctx.fillStyle = C.muted; ctx.font = `500 18px ${SANS}`;
        ctx.fillText("人物居中稳住视觉重心", W - 400, 394);
        ctx.restore();
        drawHost(ctx, hostImg, W / 2 + shift * 0.32, H, H * 0.80, 1, false);
        break;
      }

      case "KV-08": { // 鸟瞰到单点聚焦
        editorialBg(ctx, W, H, false);
        const zoomT = p < 0.28 ? 0 : p < 0.78 ? easeInOut(seg(p, 0.28, 0.52)) : 1 - easeInOut(seg(p, 0.78, 0.96));
        ctx.save();
        ctx.translate(W / 2, H / 2 + 24);
        ctx.scale(lerp(1.0, 1.72, zoomT), lerp(1.0, 1.72, zoomT));
        ctx.translate(lerp(0, -230, zoomT), lerp(0, 120, zoomT));
        const items = [
          { x: -370, y: -200, n: "A", t: "公域选题池", s: "捕捉高讨论议题" },
          { x: 30, y: -200, n: "B", t: "核心内容引擎", s: "编辑部级视觉叙事", hero: true },
          { x: -370, y: 20, n: "C", t: "私域知识沉淀", s: "长期复利资产" },
          { x: 30, y: 20, n: "D", t: "咨询与转化", s: "高信任商业闭环" }
        ];
        items.forEach((it) => {
          ctx.save();
          ctx.globalAlpha = it.hero ? 1 : lerp(1, 0.24, zoomT);
          paperCard(ctx, it.x, it.y, 340, 185, { bg: it.hero && zoomT > 0.3 ? C.yellow : "#FFFFFF", border: C.ink });
          ctx.fillStyle = C.red; ctx.font = `900 16px ${MONO}`; ctx.textAlign = "left";
          ctx.fillText(`EXHIBIT ${it.n}`, it.x + 26, it.y + 42);
          ctx.fillStyle = C.ink; ctx.font = `900 30px ${SANS}`;
          ctx.fillText(it.t, it.x + 26, it.y + 92);
          ctx.fillStyle = it.hero && zoomT > 0.3 ? C.ink : C.muted; ctx.font = `600 20px ${SANS}`;
          ctx.fillText(it.s, it.x + 26, it.y + 138);
          ctx.restore();
        });
        ctx.restore();
        break;
      }

      case "KV-09": { // 重击镜头微震
        isDark = true;
        const hitT = seg(p, 0.22, 0.36);
        const shakeT = seg(p, 0.34, 0.54);
        const amp = (1 - shakeT) * (shakeT > 0 && shakeT < 1 ? 16 : 0);
        ctx.save();
        ctx.translate(Math.sin(p * 190) * amp, Math.cos(p * 230) * amp * 0.7);
        editorialBg(ctx, W, H, true);
        drawHost(ctx, hostImg, W * 0.26, H, H * 0.80, 1, true);
        if (p >= 0.22) {
          const sc = lerp(2.1, 1.0, expoOut(hitT));
          ctx.save(); ctx.translate(W * 0.65, H * 0.52); ctx.scale(sc, sc);
          paperCard(ctx, -285, -110, 570, 220, { bg: C.yellow, border: C.ink, r: 4 });
          ctx.fillStyle = C.red; ctx.font = `900 18px ${MONO}`; ctx.textAlign = "center";
          ctx.fillText("BREAKING INSIGHT · IMPACT", 0, -44);
          ctx.fillStyle = C.ink; ctx.font = `900 58px ${SANS}`;
          ctx.fillText("效率直接翻 5 倍", 0, 32);
          ctx.restore();
        }
        ctx.restore();
        break;
      }

      case "KV-10": { // A/B-Roll 双轨画中画
        editorialBg(ctx, W, H, false);
        paperCard(ctx, 64, 106, W - 128, H - 156, { bg: "#FFFFFF", accentTop: C.ink });
        ctx.fillStyle = C.muted; ctx.font = `700 15px ${MONO}`; ctx.textAlign = "left";
        ctx.fillText("B-ROLL WORKBENCH · KANVIS STUDIO 3.0", 98, 154);
        // Editorial chart + timeline inside B-roll
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = i === 1 ? C.yellow : C.paper2;
          ctx.fillRect(104 + i * 235, H - 220, 215, 48);
          ctx.strokeStyle = C.ink; ctx.lineWidth = 1.6;
          ctx.strokeRect(104 + i * 235, H - 220, 215, 48);
        }
        const phX = lerp(104, W - 260, p);
        ctx.strokeStyle = C.red; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(phX, H - 245); ctx.lineTo(phX, H - 148); ctx.stroke();
        const r = 102 * backOut(seg(p, 0.08, 0.35));
        if (r > 4) drawHostCircle(ctx, hostImg, W - 178, H - 172, r, C.yellow, 1);
        break;
      }

      case "KV-11": { // 人物 3D 环绕卡片 (暗炭黑杂志跨页旗舰)
        isDark = true;
        editorialBg(ctx, W, H, true);
        ctx.save();
        ctx.fillStyle = "rgba(255,230,0,0.16)";
        ctx.font = `900 175px ${SANS}`; ctx.textAlign = "center";
        ctx.fillText("编辑部级", W / 2, H * 0.48);
        ctx.restore();

        const cards = [
          { t: "叙事节奏", s: "NARRATIVE", c: C.yellow },
          { t: "信息图解", s: "DATA VIZ", c: "#F6F3EA" },
          { t: "人物景深", s: "DEPTH CUT", c: C.red },
          { t: "纸媒质感", s: "EDITORIAL", c: C.yellow },
          { t: "荧光标注", s: "HIGHLIGHT", c: "#34D399" },
          { t: "精准卡点", s: "BEAT SYNC", c: "#60A5FA" }
        ];
        const angleBase = p * Math.PI * 2;
        const computed = cards.map((c, i) => {
          const a = angleBase + (i / cards.length) * Math.PI * 2;
          const x = W / 2 + Math.cos(a) * 430;
          const z = Math.sin(a);
          const y = H * 0.58 + z * 86;
          return { ...c, x, y, z, sc: lerp(0.68, 1.12, (z + 1) / 2) };
        });
        const drawCard = (c) => {
          ctx.save(); ctx.translate(c.x, c.y); ctx.scale(c.sc, c.sc);
          ctx.globalAlpha = lerp(0.45, 1, (c.z + 1) / 2);
          darkCard(ctx, -110, -54, 220, 108, c.c);
          ctx.fillStyle = c.c; ctx.font = `800 12px ${MONO}`; ctx.textAlign = "center";
          ctx.fillText(c.s, 0, -16);
          ctx.fillStyle = "#F6F3EA"; ctx.font = `900 28px ${SANS}`;
          ctx.fillText(c.t, 0, 22);
          ctx.restore();
        };
        computed.filter(c => c.z < 0).sort((a, b) => a.z - b.z).forEach(drawCard);
        drawHost(ctx, hostImg, W / 2, H, H * 0.80, 1, true);
        computed.filter(c => c.z >= 0).sort((a, b) => a.z - b.z).forEach(drawCard);
        break;
      }

      case "KV-12": { // 人物缩位圆形角标
        editorialBg(ctx, W, H, false);
        const t = easeInOut(seg(p, 0.14, 0.44));
        if (t < 0.85) drawHost(ctx, hostImg, lerp(W / 2, 150, t), lerp(H, 240, t), lerp(H * 0.80, 230, t), 1 - t, false);
        if (t > 0.2) drawHostCircle(ctx, hostImg, 136, 186, lerp(130, 74, t), C.yellow, clamp((t - 0.2) / 0.5));
        const cardT = expoOut(seg(p, 0.34, 0.65));
        ctx.save(); ctx.globalAlpha = cardT; ctx.translate(lerp(110, 0, cardT), 0);
        paperCard(ctx, 260, 118, W - 310, H - 170, { bg: "#FFFFFF", accentTop: C.yellow });
        ctx.fillStyle = C.red; ctx.font = `800 16px ${MONO}`; ctx.textAlign = "left";
        ctx.fillText("KEY FINDINGS · 数据登场", 306, 174);
        ctx.fillStyle = C.ink; ctx.font = `900 42px ${SANS}`;
        ctx.fillText("把口播做成杂志级信息图", 306, 238);
        for (let i = 0; i < 3; i++) {
          paperCard(ctx, 306 + i * 282, 300, 256, 230, { bg: C.paper, shadow: false });
          ctx.fillStyle = [C.ink, C.red, C.teal][i]; ctx.font = `900 54px ${MONO}`;
          ctx.fillText(["3.2x", "10min", "60fps"][i], 332 + i * 282, 404);
          ctx.fillStyle = C.muted; ctx.font = `700 20px ${SANS}`;
          ctx.fillText(["平均完播提升", "单条制作周期", "原生实时渲染"][i], 332 + i * 282, 474);
        }
        ctx.restore();
        break;
      }

      case "KV-13": { // 几何遮罩揭露
        editorialBg(ctx, W, H, false);
        ctx.fillStyle = C.muted; ctx.font = `800 50px ${SANS}`; ctx.textAlign = "center";
        ctx.fillText("干讲概念 · 观众划走", W / 2, H / 2 + 20);
        const r = expoOut(seg(p, 0.24, 0.72)) * Math.hypot(W, H) * 0.72;
        ctx.save(); ctx.beginPath(); ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2); ctx.clip();
        editorialBg(ctx, W, H, true);
        drawHost(ctx, hostImg, W * 0.74, H, H * 0.80, 1, true);
        editorialHighlight(ctx, 84, H * 0.41, 470, 78, 1);
        ctx.fillStyle = C.ink; ctx.font = `900 50px ${SANS}`; ctx.textAlign = "left";
        ctx.fillText("视觉化叙事揭晓", 104, H * 0.41 + 56);
        ctx.fillStyle = "#E5E7EB"; ctx.font = `600 26px ${SANS}`;
        ctx.fillText("圆形蒙版丝滑切场 · 强反差留人", 96, H * 0.58);
        ctx.restore();
        isDark = r > W * 0.4;
        break;
      }

      case "KV-14": { // 人物身后大字景深 — 杂志封面级
        editorialBg(ctx, W, H, false);
        const up = expoOut(seg(p, 0.1, 0.48));
        const drift = Math.sin(p * Math.PI * 2) * 5;
        ctx.save(); ctx.globalAlpha = up;
        // Yellow editorial stripe behind giant headline
        editorialHighlight(ctx, W * 0.14, lerp(H * 0.52, H * 0.36, up) + drift, W * 0.72, 164, up);
        ctx.fillStyle = C.ink; ctx.font = `900 180px ${SANS}`; ctx.textAlign = "center";
        ctx.fillText("深度拆解", W / 2, lerp(H * 0.65, H * 0.50, up) + drift);
        ctx.fillStyle = C.red; ctx.font = `800 22px ${MONO}`;
        ctx.fillText("EXPLAINER · COVER STORY", W / 2, H * 0.25 + drift * 0.5);
        ctx.restore();
        drawHost(ctx, hostImg, W / 2, H, H * 0.80, 1, false);
        break;
      }

      case "KV-15": { // 聚光灯压暗聚焦 — 社论清单高亮
        editorialBg(ctx, W, H, false);
        const rows = [
          ["01 · 选题钩子", "用反常识数据在 3 秒内立住悬念", "HOOK"],
          ["02 · 视觉图解", "每段核心逻辑配一张清晰信息图", "VISUAL"],
          ["03 · 节奏换气", "每 15 秒切换明暗与构图防疲劳", "PACING"],
          ["04 · 价值收口", "给出一页可直接带走的行动清单", "ACTION"]
        ];
        const act = p < 0.3 ? 0 : p < 0.6 ? 1 : p < 0.82 ? 2 : 3;
        rows.forEach((r, i) => {
          const y = 128 + i * 134;
          const isA = i === act;
          ctx.save(); ctx.globalAlpha = isA ? 1 : 0.32;
          paperCard(ctx, 120, y, W - 240, 108, { bg: isA ? C.yellow : "#FFFFFF", border: C.ink, shadow: isA });
          ctx.fillStyle = C.ink; ctx.font = `900 28px ${SANS}`; ctx.textAlign = "left";
          ctx.fillText(r[0], 158, y + 63);
          ctx.fillStyle = isA ? C.ink : C.muted; ctx.font = `600 24px ${SANS}`;
          ctx.fillText(r[1], 440, y + 63);
          ctx.fillStyle = C.red; ctx.font = `800 16px ${MONO}`; ctx.textAlign = "right";
          ctx.fillText(r[2], W - 154, y + 63);
          ctx.restore();
        });
        break;
      }

      case "KV-16": { // 动态让位弹性重排
        editorialBg(ctx, W, H, false);
        drawHost(ctx, hostImg, W * 0.23, H, H * 0.80, 1, false);
        const count = p < 0.28 ? 1 : p < 0.56 ? 2 : 3;
        const items = ["① 先给结论，不绕弯子", "② 再给证据，图表说话", "③ 最后收口，行动落地"];
        const startY = count === 1 ? H * 0.44 : count === 2 ? H * 0.34 : H * 0.22;
        for (let i = 0; i < count; i++) {
          const appear = expoOut(seg(p, i * 0.28, i * 0.28 + 0.16));
          const y = startY + i * 140;
          ctx.save(); ctx.globalAlpha = appear;
          paperCard(ctx, W * 0.44, y, W * 0.50, 110, { bg: i === count - 1 ? C.yellow : "#FFFFFF", border: C.ink });
          ctx.fillStyle = C.ink; ctx.font = `900 30px ${SANS}`; ctx.textAlign = "left";
          ctx.fillText(items[i], W * 0.44 + 34, y + 66);
          ctx.restore();
        }
        break;
      }

      case "KV-17": { // 左右双分屏对照
        const split = 0.5 + Math.sin(p * Math.PI * 2) * 0.34;
        const sx = W * split;
        editorialBg(ctx, W, H, false);
        ctx.fillStyle = C.red; ctx.font = `800 22px ${MONO}`; ctx.textAlign = "left";
        ctx.fillText("OLD WAY · 普通口播", 74, H * 0.40);
        ctx.fillStyle = C.ink; ctx.font = `900 52px ${SANS}`;
        ctx.fillText("纯念稿 + 土味弹窗", 74, H * 0.52);

        ctx.save(); ctx.beginPath(); ctx.rect(sx, 0, W - sx, H); ctx.clip();
        editorialBg(ctx, W, H, true);
        ctx.fillStyle = C.yellow; ctx.font = `800 22px ${MONO}`; ctx.textAlign = "right";
        ctx.fillText("KANVIS EDITORIAL · 高级叙事", W - 74, H * 0.40);
        ctx.fillStyle = "#F6F3EA"; ctx.font = `900 52px ${SANS}`;
        ctx.fillText("杂志排版 + 信息图解", W - 74, H * 0.52);
        ctx.restore();

        ctx.strokeStyle = C.yellow; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(sx, 78); ctx.lineTo(sx, H); ctx.stroke();
        ctx.beginPath(); ctx.arc(sx, H / 2, 26, 0, Math.PI * 2);
        ctx.fillStyle = C.yellow; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = C.ink; ctx.font = `900 22px ${MONO}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("⇄", sx, H / 2);
        break;
      }

      case "KV-18": { // 人物竖卡编辑板
        editorialBg(ctx, W, H, false);
        const hx = 78, hy = 112, hw = 295, hh = 535;
        paperCard(ctx, hx, hy, hw, hh, { bg: C.paper2, border: C.ink });
        ctx.save(); rrect(ctx, hx + 2, hy + 2, hw - 4, hh - 4, 4); ctx.clip();
        drawHost(ctx, hostImg, hx + hw / 2, hy + hh, hh * 0.90, 1, false);
        ctx.restore();
        paperCard(ctx, 418, 124, W - 472, 505, { bg: "#FFFFFF", accentTop: C.yellow });
        ctx.fillStyle = C.muted; ctx.font = `800 15px ${MONO}`; ctx.textAlign = "left";
        ctx.fillText("EDITORIAL WORKFLOW · 3 STEPS", 458, 178);
        ctx.fillStyle = C.ink; ctx.font = `900 38px ${SANS}`;
        ctx.fillText("三步跑通高完播内容产线", 458, 236);
        ["01 观点编译", "02 图解分镜", "03 自动出片"].forEach((st, i) => {
          const t = backOut(seg(p, 0.16 + i * 0.18, 0.34 + i * 0.18));
          if (t <= 0.02) return;
          ctx.save(); ctx.translate(458 + i * 246 + 105, 405); ctx.scale(t, t);
          paperCard(ctx, -105, -78, 210, 156, { bg: i === 2 ? C.yellow : C.paper, border: C.ink });
          ctx.fillStyle = C.ink; ctx.font = `900 24px ${SANS}`; ctx.textAlign = "center";
          ctx.fillText(st, 0, 8);
          ctx.restore();
        });
        break;
      }

      case "KV-19": { // 克制上浮渐显
        editorialBg(ctx, W, H, false);
        const t1 = expoOut(seg(p, 0.1, 0.45));
        const t2 = expoOut(seg(p, 0.28, 0.62));
        ctx.save(); ctx.globalAlpha = t1;
        ctx.fillStyle = C.red; ctx.font = `800 18px ${MONO}`; ctx.textAlign = "center";
        ctx.fillText("EDITORIAL PRINCIPLE NO. 01", W / 2, H * 0.36 + (1 - t1) * 28);
        editorialHighlight(ctx, W / 2 - 375, H * 0.42 + (1 - t1) * 32, 750, 84, t1);
        ctx.fillStyle = C.ink; ctx.font = `900 60px ${SANS}`;
        ctx.fillText("克制，才是高级感的起点", W / 2, H * 0.42 + 60 + (1 - t1) * 32);
        ctx.globalAlpha = t2;
        ctx.fillStyle = C.muted; ctx.font = `600 26px ${SERIF}`;
        ctx.fillText("大面积留白 · 精准层级 · 不抢口播主角的注意力", W / 2, H * 0.62 + (1 - t2) * 22);
        ctx.restore();
        break;
      }

      case "KV-20": { // 弹性过冲弹出
        editorialBg(ctx, W, H, false);
        drawHost(ctx, hostImg, W * 0.25, H, H * 0.80, 1, false);
        const pills = ["⚡ 杂志级排版", "🎯 数据化叙事", "🔥 60fps 实播"];
        pills.forEach((txt, i) => {
          const s = backOut(seg(p, 0.12 + i * 0.18, 0.32 + i * 0.18), 2.1);
          if (s <= 0.01) return;
          ctx.save(); ctx.translate(W * 0.66, 230 + i * 138); ctx.scale(s, s);
          paperCard(ctx, -230, -44, 460, 88, { bg: [C.yellow, "#FFFFFF", C.ink][i], border: C.ink, r: 44 });
          ctx.fillStyle = i === 2 ? C.yellow : C.ink; ctx.font = `900 32px ${SANS}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText(txt, 0, 0);
          ctx.restore();
        });
        break;
      }

      case "KV-21": { // 模糊对焦落定
        isDark = true;
        editorialBg(ctx, W, H, true);
        const t = expoOut(seg(p, 0.12, 0.52));
        const blur = (1 - t) * 24;
        ctx.save();
        ctx.translate(W / 2, H / 2 + 10); ctx.scale(lerp(1.42, 1.0, t), lerp(1.42, 1.0, t));
        ctx.globalAlpha = clamp(t * 1.4);
        if (blur > 0.4) ctx.filter = `blur(${blur.toFixed(1)}px)`;
        ctx.fillStyle = C.yellow; ctx.font = `900 132px ${MONO}`; ctx.textAlign = "center";
        ctx.fillText("10X", 0, -6);
        ctx.fillStyle = "#F6F3EA"; ctx.font = `800 38px ${SANS}`;
        ctx.fillText("一人公司的内容杠杆", 0, 74);
        ctx.restore();
        break;
      }

      case "KV-22": { // 3D 透视翻入立面
        editorialBg(ctx, W, H, false);
        const t = expoOut(seg(p, 0.12, 0.62));
        ctx.save(); ctx.translate(W / 2, H / 2 + 24);
        ctx.transform(lerp(0.28, 1.0, t), lerp(0.24, 0.03, t) * (1 - t * 0.7), 0, 1, 0, 0);
        paperCard(ctx, -390, -205, 780, 410, { bg: "#FFFFFF", accentTop: C.yellow });
        ctx.fillStyle = C.red; ctx.font = `800 16px ${MONO}`; ctx.textAlign = "left";
        ctx.fillText("3D MAGAZINE SPREAD · TILT-IN", -342, -140);
        ctx.fillStyle = C.ink; ctx.font = `900 44px ${SANS}`;
        ctx.fillText("把普通网页变成纪录片级展板", -342, -62);
        ctx.fillStyle = C.muted; ctx.font = `600 24px ${SANS}`;
        ctx.fillText("带硬朗纸媒阴影沿 Y 轴从侧面优雅转正立起", -342, 10);
        ctx.restore();
        break;
      }

      case "KV-23": { // 3D 双面翻牌揭晓
        editorialBg(ctx, W, H, false);
        const angle = easeInOut(seg(p, 0.30, 0.66)) * Math.PI;
        const isBack = angle > Math.PI / 2;
        ctx.save(); ctx.translate(W / 2, H / 2 + 24);
        ctx.scale(Math.max(0.03, Math.abs(Math.cos(angle))), 1);
        paperCard(ctx, -350, -185, 700, 370, { bg: isBack ? C.yellow : C.ink, border: C.ink });
        ctx.fillStyle = isBack ? C.red : "#F87171"; ctx.font = `900 20px ${MONO}`; ctx.textAlign = "center";
        ctx.fillText(isBack ? "✓ 正确认知" : "✕ 常见误区", 0, -70);
        ctx.fillStyle = isBack ? C.ink : "#F6F3EA"; ctx.font = `900 46px ${SANS}`;
        ctx.fillText(isBack ? "先定叙事结构，再配视觉" : "盲目堆砌炫酷花哨特效", 0, 18);
        ctx.restore();
        break;
      }

      case "KV-24": { // 悬浮微动待机 — 剪报贴纸云
        editorialBg(ctx, W, H, false);
        const badges = [
          { x: 270, y: 265, t: "深度选题", bg: C.yellow },
          { x: 640, y: 225, t: "Kanvis Studio", bg: "#FFFFFF" },
          { x: 1010, y: 275, t: "视觉图解", bg: C.ink, inv: true },
          { x: 430, y: 485, t: "知识复利", bg: "#FFFFFF" },
          { x: 850, y: 475, t: "精准节奏", bg: C.yellow }
        ];
        badges.forEach((b, i) => {
          const dy = Math.sin(p * Math.PI * 2 + i * 1.3) * 14;
          paperCard(ctx, b.x - 135, b.y - 52 + dy, 270, 104, { bg: b.bg, border: C.ink });
          ctx.fillStyle = b.inv ? C.yellow : C.ink;
          ctx.font = `900 28px ${SANS}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText(b.t, b.x, b.y + dy);
        });
        break;
      }

      case "KV-25": { // 波浪错峰梯次入场
        editorialBg(ctx, W, H, false);
        const list = ["01 · 暖米白纸底 + 炭黑墨水，耐看不刺眼", "02 · 高亮黄只标核心词，绝不滥用色彩", "03 · 110ms 错峰依次入场，节奏如鼓点", "04 · 留足呼吸留白，信息一眼扫清"];
        list.forEach((txt, i) => {
          const t = expoOut(seg(p, 0.08 + i * 0.12, 0.34 + i * 0.12));
          const y = 148 + i * 124;
          ctx.save(); ctx.globalAlpha = t; ctx.translate(lerp(90, 0, t), 0);
          paperCard(ctx, 160, y, W - 320, 96, { bg: i === 1 ? C.yellow : "#FFFFFF", border: C.ink });
          ctx.fillStyle = C.ink; ctx.font = `800 29px ${SANS}`; ctx.textAlign = "left";
          ctx.fillText(txt, 204, y + 58);
          ctx.restore();
        });
        break;
      }

      case "KV-26": { // 印章砸下定稿
        const slam = seg(p, 0.28, 0.42);
        const shake = seg(p, 0.40, 0.58);
        const amp = shake > 0 && shake < 1 ? (1 - shake) * 14 : 0;
        ctx.save(); ctx.translate(Math.sin(p * 200) * amp, Math.cos(p * 170) * amp);
        editorialBg(ctx, W, H, false);
        paperCard(ctx, 200, 128, W - 400, H - 210, { bg: "#FFFFFF", accentTop: C.ink });
        ctx.fillStyle = C.ink; ctx.font = `900 42px ${SERIF}`; ctx.textAlign = "left";
        ctx.fillText("《编辑部终审定稿单》", 260, 224);
        ctx.fillStyle = C.muted; ctx.font = `600 25px ${SANS}`;
        ctx.fillText("• 原生 Canvas 2D 实现，无外部 JS 依赖", 260, 306);
        ctx.fillText("• 编辑部杂志级视觉体系，高辨识度", 260, 364);
        ctx.fillText("• 支持 60fps 交互与无损成片导出", 260, 422);
        if (p >= 0.28) {
          const sc = lerp(2.8, 1.0, expoOut(slam));
          ctx.save(); ctx.translate(W * 0.71, H * 0.65); ctx.rotate(-0.18); ctx.scale(sc, sc);
          ctx.globalAlpha = clamp(slam * 2);
          ctx.strokeStyle = C.red; ctx.lineWidth = 8;
          rrect(ctx, -155, -62, 310, 124, 10); ctx.stroke();
          ctx.fillStyle = C.red; ctx.font = `900 52px ${SANS}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText("终审通过", 0, 0);
          ctx.restore();
        }
        ctx.restore();
        break;
      }

      case "KV-27": { // 斜向扫光高光
        isDark = true;
        editorialBg(ctx, W, H, true);
        const bx = (W - 640) / 2, by = (H - 220) / 2 + 20;
        paperCard(ctx, bx, by, 640, 220, { bg: C.yellow, border: C.ink, r: 8 });
        ctx.fillStyle = C.red; ctx.font = `900 18px ${MONO}`; ctx.textAlign = "center";
        ctx.fillText("KANVIS STUDIO · EDITORIAL SEAL", W / 2, by + 68);
        ctx.fillStyle = C.ink; ctx.font = `900 50px ${SANS}`;
        ctx.fillText("杂志级动效视觉认证", W / 2, by + 144);
        ctx.save(); rrect(ctx, bx, by, 640, 220, 8); ctx.clip();
        const sx = lerp(bx - 220, bx + 860, easeInOut(seg(p, 0.18, 0.78)));
        const sg = ctx.createLinearGradient(sx - 90, by, sx + 90, by + 220);
        sg.addColorStop(0, "rgba(255,255,255,0)"); sg.addColorStop(0.5, "rgba(255,255,255,0.68)"); sg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.moveTo(sx - 60, by); ctx.lineTo(sx + 80, by); ctx.lineTo(sx - 20, by + 220); ctx.lineTo(sx - 160, by + 220); ctx.closePath(); ctx.fill();
        ctx.restore();
        break;
      }

      case "KV-28": { // 形态渐变魔术移动
        editorialBg(ctx, W, H, false);
        const t = easeInOut(seg(p, 0.30, 0.65));
        const x = lerp(W / 2 - 280, 78, t), y = lerp(H / 2 - 110, 108, t);
        const w = lerp(560, 320, t), h = lerp(230, 76, t);
        paperCard(ctx, x, y, w, h, { bg: C.yellow, border: C.ink });
        ctx.fillStyle = C.ink; ctx.font = `900 ${Math.round(lerp(62, 26, t))}px ${MONO}`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("+320% 完播率", x + w / 2, y + h / 2);
        if (t > 0.35) {
          const dt = expoOut(seg(t, 0.35, 1));
          ctx.save(); ctx.globalAlpha = dt;
          paperCard(ctx, 78, 212, W - 156, H - 266, { bg: "#FFFFFF", border: C.ink });
          ctx.fillStyle = C.ink; ctx.font = `900 30px ${SANS}`; ctx.textAlign = "left";
          ctx.fillText("细项拆解 · 视觉锚点丝滑收缩至左上角", 122, 280);
          [C.ink, C.red, C.teal].forEach((c, i) => {
            ctx.fillStyle = c; ctx.fillRect(122, 330 + i * 74, lerp(80, 560 + i * 160, dt), 44);
          });
          ctx.restore();
        }
        break;
      }

      case "KV-29": { // 重音脉冲跳动 + 干净退场
        editorialBg(ctx, W, H, false);
        drawHost(ctx, hostImg, W * 0.25, H, H * 0.80, 1, false);
        const enter = expoOut(seg(p, 0.08, 0.26));
        const pulse = Math.sin(seg(p, 0.38, 0.56) * Math.PI) * 0.16;
        const exit = easeInOut(seg(p, 0.78, 0.94));
        ctx.save(); ctx.globalAlpha = enter * (1 - exit);
        ctx.translate(W * 0.65, H * 0.50 - exit * 26);
        ctx.scale(enter * (1 + pulse), enter * (1 + pulse));
        paperCard(ctx, -260, -88, 520, 176, { bg: C.yellow, border: C.ink });
        ctx.fillStyle = C.ink; ctx.font = `900 54px ${SANS}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("踩点重音！", 0, 0);
        ctx.restore();
        break;
      }

      case "KV-30": { // 动能文字排浪
        isDark = true;
        editorialBg(ctx, W, H, true);
        const words = ["信息密度", "决定", "观众是否", "看到最后"];
        words.forEach((w, i) => {
          const t = backOut(seg(p, 0.08 + i * 0.16, 0.22 + i * 0.16), 1.8);
          if (t <= 0.02) return;
          const x = W * (i % 2 === 0 ? 0.34 : 0.66), y = H * (i < 2 ? 0.40 : 0.64);
          ctx.save(); ctx.translate(x, y); ctx.scale(t, t);
          if (i === 3) editorialHighlight(ctx, -195, -52, 390, 104, 1);
          ctx.fillStyle = i === 3 ? C.ink : "#F6F3EA";
          ctx.font = `900 ${i === 3 ? 82 : 70}px ${SANS}`;
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText(w, 0, 0);
          ctx.restore();
        });
        break;
      }

      case "KV-31": { // 极客终端逐字敲击
        isDark = true;
        editorialBg(ctx, W, H, true);
        darkCard(ctx, 110, 114, W - 220, H - 176, C.yellow);
        const cmd = "$ kanvis render --style editorial-magazine --shots 50";
        const typed = cmd.slice(0, Math.floor(seg(p, 0.05, 0.42) * cmd.length));
        ctx.font = `700 24px ${MONO}`; ctx.textAlign = "left";
        ctx.fillStyle = C.yellow;
        ctx.fillText(typed + (p < 0.46 && Math.floor(p * 20) % 2 === 0 ? "▌" : ""), 152, 206);
        const logs = [
          "[1/3] Generating procedural newsprint texture... OK",
          "[2/3] Rendering 50 editorial magazine scenes... 100%",
          "[3/3] Encoding H.264 + AAC showcase video... DONE",
          "✓ Output ready: kanvis_original_50_showcase.mp4"
        ];
        logs.forEach((line, i) => {
          if (p < 0.48 + i * 0.11) return;
          ctx.fillStyle = i === 3 ? "#34D399" : "#D6D3CD";
          ctx.fillText(line, 152, 282 + i * 56);
        });
        break;
      }

      case "KV-32": { // 荧光笔划过重点 — 经典编辑部镜头！
        editorialBg(ctx, W, H, false);
        paperCard(ctx, 130, 126, W - 260, H - 200, { bg: "#FFFFFF", border: C.ink });
        ctx.fillStyle = C.muted; ctx.font = `800 15px ${MONO}`; ctx.textAlign = "left";
        ctx.fillText("EXCERPT · EDITORIAL HIGHLIGHT", 190, 198);
        ctx.fillStyle = "rgba(24,24,22,0.38)"; ctx.font = `600 34px ${SERIF}`;
        ctx.fillText("大多数人把精力耗在寻找更花哨的剪辑插件上，", 190, 294);
        const sw = expoOut(seg(p, 0.18, 0.64));
        editorialHighlight(ctx, 184, 342, sw * 810, 56, 1, C.yellow);
        ctx.fillStyle = C.ink; ctx.font = `900 36px ${SANS}`;
        ctx.fillText("真正留住观众的，是杂志级清晰的信息结构。", 190, 382);
        ctx.fillStyle = "rgba(24,24,22,0.38)"; ctx.font = `600 34px ${SERIF}`;
        ctx.fillText("用克制排版与明确高亮，把复杂观点一眼讲透。", 190, 468);
        break;
      }

      case "KV-33": { // 遮罩擦除字幕条
        editorialBg(ctx, W, H, false);
        drawHost(ctx, hostImg, W * 0.25, H, H * 0.80, 1, false);
        const t1 = expoOut(seg(p, 0.12, 0.42)), t2 = expoOut(seg(p, 0.30, 0.62));
        ctx.fillStyle = C.ink; ctx.fillRect(W * 0.46, H * 0.50, t1 * 560, 4);
        ctx.save(); ctx.beginPath(); ctx.rect(W * 0.46, H * 0.34, 620, H * 0.16); ctx.clip();
        ctx.fillStyle = C.muted; ctx.font = `800 42px ${SANS}`; ctx.textAlign = "left";
        ctx.fillText("问题不在特效不够炫", W * 0.46, lerp(H * 0.56, H * 0.46, t1));
        ctx.restore();
        ctx.save(); ctx.beginPath(); ctx.rect(W * 0.46, H * 0.505, 620, H * 0.24); ctx.clip();
        editorialHighlight(ctx, W * 0.46, lerp(H * 0.44, H * 0.535, t2), 470, 74, 1);
        ctx.fillStyle = C.ink; ctx.font = `900 50px ${SANS}`; ctx.textAlign = "left";
        ctx.fillText("而在叙事缺少层级", W * 0.46 + 16, lerp(H * 0.44, H * 0.59, t2));
        ctx.restore();
        break;
      }

      case "KV-34": { // 等宽数字高速滚动
        editorialBg(ctx, W, H, false);
        drawHost(ctx, hostImg, W * 0.24, H, H * 0.80, 1, false);
        const t = expoOut(seg(p, 0.10, 0.68));
        const val = (t * 86.4).toFixed(1);
        ctx.save(); ctx.translate(W * 0.66, H * 0.48);
        editorialHighlight(ctx, -230, -90, 460, 130, clamp(t * 1.4));
        ctx.fillStyle = C.ink; ctx.font = `900 124px ${MONO}`; ctx.textAlign = "center";
        ctx.fillText(`${val}%`, 0, 14);
        ctx.fillStyle = C.red; ctx.font = `900 28px ${SANS}`;
        ctx.fillText("▲ 制作效率平均提升幅度", 0, 92);
        ctx.restore();
        break;
      }

      case "KV-35": { // 路径描绘 + 流动数据线
        editorialBg(ctx, W, H, false);
        const srcs = ["公众号长文", "播客逐字稿", "飞书文档", "实战案例"];
        const tx = W * 0.72, ty = H * 0.52;
        srcs.forEach((s, i) => {
          const sy = 180 + i * 124;
          paperCard(ctx, 96, sy - 32, 224, 64, { bg: "#FFFFFF", border: C.ink });
          ctx.fillStyle = C.ink; ctx.font = `800 23px ${SANS}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText(s, 208, sy);
          const dt = expoOut(seg(p, 0.08 + i * 0.08, 0.50 + i * 0.08));
          ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.setLineDash([8, 7]); ctx.lineDashOffset = -p * 240;
          ctx.beginPath(); ctx.moveTo(320, sy);
          ctx.bezierCurveTo(510, sy, 560, ty, lerp(320, tx - 135, dt), lerp(sy, ty, dt));
          ctx.stroke(); ctx.setLineDash([]);
          if (dt > 0.9) {
            const u = (p * 1.8 + i * 0.22) % 1;
            ctx.beginPath(); ctx.arc(lerp(320, tx - 135, u), lerp(sy, ty, easeInOut(u)), 8, 0, Math.PI * 2);
            ctx.fillStyle = C.red; ctx.fill();
          }
        });
        paperCard(ctx, tx - 135, ty - 76, 280, 152, { bg: C.yellow, border: C.ink });
        ctx.fillStyle = C.ink; ctx.font = `900 32px ${SANS}`; ctx.textAlign = "center";
        ctx.fillText("Kanvis 引擎", tx + 5, ty - 12);
        ctx.fillStyle = C.ink; ctx.font = `700 19px ${SANS}`;
        ctx.fillText("统一编译 · 多端输出", tx + 5, ty + 32);
        break;
      }

      case "KV-36": { // 柱状趋势生长图 — 经典社论数据图
        editorialBg(ctx, W, H, false);
        const vals = [22, 34, 49, 63, 81, 100];
        const labs = ["Q1", "Q2", "Q3", "Q4", "Q5", "Q6"];
        const baseY = H - 126, leftX = 200, gap = 148;
        // Horizontal grid ticks
        for (let g = 1; g <= 4; g++) {
          const gy = baseY - g * 100;
          ctx.strokeStyle = C.rule; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(leftX - 50, gy); ctx.lineTo(W - 150, gy); ctx.stroke();
        }
        ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(leftX - 50, baseY); ctx.lineTo(W - 150, baseY); ctx.stroke();
        vals.forEach((v, i) => {
          const gt = expoOut(seg(p, 0.12 + i * 0.08, 0.44 + i * 0.08));
          const bh = v * 3.8 * gt;
          const x = leftX + i * gap;
          const isTop = i === vals.length - 1;
          ctx.fillStyle = isTop ? C.yellow : C.ink;
          ctx.fillRect(x, baseY - bh, 82, bh);
          ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
          ctx.strokeRect(x, baseY - bh, 82, bh);
          ctx.fillStyle = C.ink; ctx.font = `800 20px ${MONO}`; ctx.textAlign = "center";
          ctx.fillText(labs[i], x + 41, baseY + 34);
          if (gt > 0.7) {
            ctx.fillStyle = isTop ? C.red : C.muted;
            ctx.fillText(`${Math.round(v * gt)}%`, x + 41, baseY - bh - 14);
          }
        });
        break;
      }

      case "KV-37": { // 折线推演 + 拐点标注
        editorialBg(ctx, W, H, false);
        const pts = [[150, 560], [335, 500], [520, 455], [705, 320], [890, 250], [1085, 165]];
        const prog = easeInOut(seg(p, 0.10, 0.75));
        const maxSeg = prog * (pts.length - 1);
        ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(130, 580); ctx.lineTo(1120, 580); ctx.stroke();
        ctx.strokeStyle = C.red; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) {
          if (maxSeg >= i) ctx.lineTo(pts[i][0], pts[i][1]);
          else if (maxSeg > i - 1) {
            const f = maxSeg - (i - 1);
            ctx.lineTo(lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f));
          }
        }
        ctx.stroke();
        if (prog > 0.62) {
          const [kx, ky] = pts[3];
          ctx.beginPath(); ctx.arc(kx, ky, 10, 0, Math.PI * 2); ctx.fillStyle = C.yellow; ctx.fill();
          ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.stroke();
          paperCard(ctx, kx - 120, ky - 100, 240, 62, { bg: C.yellow, border: C.ink });
          ctx.fillStyle = C.ink; ctx.font = `900 22px ${SANS}`; ctx.textAlign = "center";
          ctx.fillText("▲ 复利拐点 +240%", kx, ky - 62);
        }
        break;
      }

      case "KV-38": { // 3D 关键词景深隧道
        isDark = true;
        editorialBg(ctx, W, H, true);
        const words = ["叙事", "数据图", "知识库", "工作流", "留白", "节奏", "高完播", "MCP", "Skill", "矩阵", "复利", "一人公司", "景深", "剪报", "证据链", "提效"];
        words.forEach((w, i) => {
          const u = (i / words.length + p * 1.1) % 1;
          const ang = i * 2.39996;
          const rad = (70 + (i * 29) % 130) * (0.4 + u * 2.15);
          const x = W / 2 + Math.cos(ang) * rad * 1.45;
          const y = H / 2 + 18 + Math.sin(ang) * rad * 0.85;
          const fz = 14 + u * 48;
          const op = u < 0.2 ? u / 0.2 : u < 0.8 ? 1 - (u - 0.2) * 0.6 : (1 - u) / 0.2 * 0.4;
          ctx.save(); ctx.globalAlpha = clamp(op);
          ctx.fillStyle = i % 3 === 0 ? C.yellow : i % 3 === 1 ? "#F6F3EA" : C.red;
          ctx.font = `900 ${Math.round(fz)}px ${SANS}`; ctx.textAlign = "center";
          ctx.fillText(w, x, y);
          ctx.restore();
        });
        break;
      }

      case "KV-39": { // 磨砂纸媒叠层卡
        editorialBg(ctx, W, H, false);
        drawHost(ctx, hostImg, W * 0.25, H, H * 0.80, 1, false);
        const t = expoOut(seg(p, 0.12, 0.48));
        ctx.save(); ctx.globalAlpha = t;
        paperCard(ctx, W * 0.46, 175 + (1 - t) * 28, W * 0.47, 340, { bg: "rgba(255,255,255,0.92)", accentTop: C.yellow });
        ctx.fillStyle = C.red; ctx.font = `800 16px ${MONO}`; ctx.textAlign = "left";
        ctx.fillText("EDITORIAL NOTE CARD", W * 0.46 + 36, 232);
        ctx.fillStyle = C.ink; ctx.font = `900 40px ${SANS}`;
        ctx.fillText("通透轻盈的编辑部浮层", W * 0.46 + 36, 300);
        ctx.fillStyle = C.muted; ctx.font = `600 23px ${SANS}`;
        ctx.fillText("纸质描边 + 硬朗微投影，与实拍人物自然融合", W * 0.46 + 36, 372);
        ctx.restore();
        break;
      }

      case "KV-40": { // 三栏数据简报面板
        editorialBg(ctx, W, H, false);
        const kpis = [
          { k: "视觉识别度", v: "TOP 1%", c: C.yellow },
          { k: "收录镜头数", v: "50 套", c: "#FFFFFF" },
          { k: "渲染帧率", v: "60fps", c: C.ink, inv: true }
        ];
        kpis.forEach((m, i) => {
          const t = expoOut(seg(p, 0.1 + i * 0.12, 0.45 + i * 0.12));
          const x = 104 + i * 370, y = 210 + (1 - t) * 36;
          ctx.save(); ctx.globalAlpha = t;
          paperCard(ctx, x, y, 330, 276, { bg: m.c, border: C.ink });
          ctx.fillStyle = m.inv ? C.yellow : C.ink; ctx.font = `900 68px ${MONO}`; ctx.textAlign = "center";
          ctx.fillText(m.v, x + 165, y + 146);
          ctx.fillStyle = m.inv ? "#E5E7EB" : C.muted; ctx.font = `800 24px ${SANS}`;
          ctx.fillText(m.k, x + 165, y + 216);
          ctx.restore();
        });
        break;
      }

      case "KV-41": { // 浅景深焦点接力
        editorialBg(ctx, W, H, false);
        const focusB = easeInOut(seg(p, 0.35, 0.62));
        const drawCard = (x, y, title, sub, focus) => {
          ctx.save();
          const sc = lerp(0.94, 1.04, focus), blur = (1 - focus) * 6;
          ctx.translate(x, y); ctx.scale(sc, sc); ctx.globalAlpha = lerp(0.48, 1, focus);
          if (blur > 0.4) ctx.filter = `blur(${blur.toFixed(1)}px)`;
          paperCard(ctx, -230, -150, 460, 300, { bg: focus > 0.5 ? "#FFFFFF" : C.paper2, accentTop: focus > 0.5 ? C.yellow : null });
          ctx.fillStyle = C.ink; ctx.font = `900 38px ${SANS}`; ctx.textAlign = "center";
          ctx.fillText(title, 0, -14);
          ctx.fillStyle = C.muted; ctx.font = `600 22px ${SANS}`;
          ctx.fillText(sub, 0, 46);
          ctx.restore();
        };
        if (focusB < 0.5) {
          drawCard(W * 0.66, H * 0.54, "方案 B · 编辑部模板", "统一质感与叙事节奏", focusB);
          drawCard(W * 0.34, H * 0.50, "方案 A · 零散拼凑", "风格割裂缺乏辨识度", 1 - focusB);
        } else {
          drawCard(W * 0.34, H * 0.50, "方案 A · 零散拼凑", "风格割裂缺乏辨识度", 1 - focusB);
          drawCard(W * 0.66, H * 0.54, "方案 B · 编辑部模板", "统一质感与叙事节奏", focusB);
        }
        break;
      }

      case "KV-42": { // 取景框锁定高亮
        isDark = true;
        editorialBg(ctx, W, H, true);
        const lock = expoOut(seg(p, 0.12, 0.55));
        const pad = lerp(88, 0, lock);
        const cx = W / 2, cy = H / 2 + 20, bw = 640 + pad * 2, bh = 250 + pad * 2;
        const x1 = cx - bw / 2, y1 = cy - bh / 2, x2 = cx + bw / 2, y2 = cy + bh / 2, L = 44;
        ctx.strokeStyle = C.yellow; ctx.lineWidth = 6;
        [[x1, y1, 1, 1], [x2, y1, -1, 1], [x1, y2, 1, -1], [x2, y2, -1, -1]].forEach(([x, y, dx, dy]) => {
          ctx.beginPath(); ctx.moveTo(x + dx * L, y); ctx.lineTo(x, y); ctx.lineTo(x, y + dy * L); ctx.stroke();
        });
        ctx.fillStyle = "#F6F3EA"; ctx.font = `900 56px ${SANS}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("核心议题精准锁定", cx, cy);
        break;
      }

      case "KV-43": { // 暗场白纸拟物反差 + 红笔圈注
        isDark = true;
        editorialBg(ctx, W, H, true);
        const up = expoOut(seg(p, 0.1, 0.45));
        ctx.save(); ctx.translate(W / 2, lerp(H + 200, H / 2 + 20, up)); ctx.rotate(-0.03);
        paperCard(ctx, -380, -200, 760, 400, { bg: "#FFFFFF", border: C.ink });
        ctx.fillStyle = C.ink; ctx.font = `900 44px ${SERIF}`; ctx.textAlign = "center";
        ctx.fillText("核心结论：节奏决定完播", 0, -18);
        ctx.fillStyle = C.muted; ctx.font = `600 23px ${SANS}`;
        ctx.fillText("暗场中切入斜角白纸证据卡 + 红笔手绘圈重点", 0, 56);
        const ct = expoOut(seg(p, 0.45, 0.82));
        if (ct > 0.01) {
          ctx.strokeStyle = C.red; ctx.lineWidth = 6;
          ctx.beginPath(); ctx.ellipse(145, -30, 148, 46, -0.05, 0, Math.PI * 2 * ct); ctx.stroke();
        }
        ctx.restore();
        break;
      }

      case "KV-44": { // 物理缓动曲线可视化
        editorialBg(ctx, W, H, false);
        const tracks = [
          { name: "Expo Out · 极速刹停（编辑部首选）", fn: expoOut, c: C.ink },
          { name: "Back Out · 轻快回弹（胶囊标签）", fn: backOut, c: C.red },
          { name: "Linear · 机械匀速（进度与漂移）", fn: (x) => x, c: C.muted }
        ];
        const t = seg(p, 0.12, 0.78);
        tracks.forEach((tr, i) => {
          const y = 200 + i * 160;
          ctx.fillStyle = tr.c; ctx.font = `900 24px ${SANS}`; ctx.textAlign = "left";
          ctx.fillText(tr.name, 140, y - 34);
          ctx.strokeStyle = C.rule; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(140, y + 18); ctx.lineTo(W - 140, y + 18); ctx.stroke();
          const x = lerp(164, W - 180, tr.fn(t));
          ctx.beginPath(); ctx.arc(x, y + 18, 22, 0, Math.PI * 2);
          ctx.fillStyle = i === 0 ? C.yellow : tr.c; ctx.fill();
          ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.stroke();
        });
        break;
      }

      case "KV-45": { // 15 秒视觉换气转场
        const sw = p >= 0.45;
        isDark = !sw;
        editorialBg(ctx, W, H, isDark);
        drawHost(ctx, hostImg, sw ? W * 0.75 : W * 0.25, H, H * 0.80, 1, isDark);
        ctx.fillStyle = sw ? C.ink : "#F6F3EA"; ctx.font = `900 54px ${SANS}`;
        ctx.textAlign = sw ? "left" : "right";
        ctx.fillText(sw ? "换气后 · 暖白编辑页" : "前 15 秒 · 炭黑暗场", sw ? 96 : W - 96, H * 0.46);
        ctx.fillStyle = sw ? C.red : C.yellow; ctx.font = `800 26px ${SANS}`;
        ctx.fillText(sw ? "黑白强反差一键刷新注意力" : "持续单一背景容易审美疲劳", sw ? 96 : W - 96, H * 0.56);
        break;
      }

      case "KV-46": { // 蓄力预备与余震跟随
        editorialBg(ctx, W, H, false);
        let x = 220;
        if (p < 0.25) x = lerp(220, 150, easeInOut(seg(p, 0.08, 0.25)));
        else if (p < 0.65) x = lerp(150, W - 470, backOut(seg(p, 0.25, 0.62), 1.9));
        else x = W - 470;
        paperCard(ctx, x, H / 2 - 96, 350, 212, { bg: C.yellow, border: C.ink });
        ctx.fillStyle = C.red; ctx.font = `900 18px ${MONO}`; ctx.textAlign = "center";
        ctx.fillText(p < 0.25 ? "← ANTICIPATION 蓄力" : "FOLLOW-THROUGH 过冲 →", x + 175, H / 2 - 20);
        ctx.fillStyle = C.ink; ctx.font = `900 38px ${SANS}`;
        ctx.fillText("真实物理惯性", x + 175, H / 2 + 40);
        break;
      }

      case "KV-47": { // 顶部章节进度胶囊
        editorialBg(ctx, W, H, false);
        drawHost(ctx, hostImg, W / 2, H, H * 0.78, 1, false);
        const chs = ["01 破题", "02 证据", "03 拆解", "04 结论"];
        const cur = Math.min(3, Math.floor(p * 4));
        const bw = 820, bx = (W - bw) / 2, by = 104;
        paperCard(ctx, bx, by, bw, 62, { bg: "#FFFFFF", border: C.ink, r: 31 });
        chs.forEach((c, i) => {
          const cx = bx + 16 + i * 198;
          if (i === cur) {
            rrect(ctx, cx, by + 9, 190, 44, 22);
            ctx.fillStyle = C.yellow; ctx.fill();
            ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.stroke();
          }
          ctx.fillStyle = i === cur ? C.ink : C.muted;
          ctx.font = `900 20px ${SANS}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText(c, cx + 95, by + 31);
        });
        break;
      }

      case "KV-48": { // 左下角专业人名条 — 纪录片署名条
        editorialBg(ctx, W, H, false);
        drawHost(ctx, hostImg, W * 0.62, H, H * 0.82, 1, false);
        const vis = expoOut(seg(p, 0.12, 0.36)) * (1 - easeInOut(seg(p, 0.78, 0.94)));
        if (vis > 0.02) {
          ctx.save(); ctx.globalAlpha = vis;
          const x = 68, y = H - 182;
          ctx.fillStyle = C.yellow; ctx.fillRect(x, y, 12, 102 * vis);
          ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.strokeRect(x, y, 12, 102 * vis);
          paperCard(ctx, x + 12, y, 456 * vis, 102, { bg: C.ink, border: C.ink, r: 0 });
          ctx.save(); ctx.beginPath(); ctx.rect(x + 12, y, 456 * vis, 102); ctx.clip();
          ctx.fillStyle = C.yellow; ctx.font = `900 30px ${SANS}`; ctx.textAlign = "left";
          ctx.fillText("Kanvis 康少", x + 36, y + 42);
          ctx.fillStyle = "#E5E7EB"; ctx.font = `600 18px ${SANS}`;
          ctx.fillText("AI 工作流架构师 · Kanvis Studio 作者", x + 36, y + 78);
          ctx.restore(); ctx.restore();
        }
        break;
      }

      case "KV-49": { // 局部框选 + 放大镜指引
        editorialBg(ctx, W, H, false);
        paperCard(ctx, 90, 118, W - 180, H - 176, { bg: "#FFFFFF", border: C.ink });
        ctx.fillStyle = C.muted; ctx.font = `700 22px ${MONO}`; ctx.textAlign = "left";
        ctx.fillText("export const kanvisMotion = {", 136, 224);
        ctx.fillText('  aesthetic: "editorial-magazine",', 136, 276);
        const bt = expoOut(seg(p, 0.16, 0.42));
        editorialHighlight(ctx, 132, 296, 480 * bt, 46, 1);
        ctx.fillStyle = C.ink; ctx.font = `800 22px ${MONO}`;
        ctx.fillText('  renderer: "Native Canvas 2D",', 136, 328);
        ctx.fillStyle = C.muted; ctx.font = `700 22px ${MONO}`;
        ctx.fillText("  shots: 50, fps: 60", 136, 380);
        ctx.fillText("};", 136, 432);
        const mt = backOut(seg(p, 0.36, 0.62));
        if (mt > 0.05) {
          const mx = W - 250, my = H * 0.48, mr = 122 * mt;
          ctx.strokeStyle = C.red; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.moveTo(612, 319); ctx.lineTo(mx - mr, my); ctx.stroke();
          ctx.save(); ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2);
          ctx.fillStyle = C.yellow; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.stroke(); ctx.clip();
          ctx.fillStyle = C.ink; ctx.font = `900 22px ${MONO}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText("NATIVE CANVAS", mx, my - 12);
          ctx.fillStyle = C.red; ctx.font = `800 17px ${SANS}`;
          ctx.fillText("1.8x 细节放大核验", mx, my + 24);
          ctx.restore();
        }
        break;
      }

      case "KV-50": { // 弹幕共鸣 + 关注互动 CTA
        editorialBg(ctx, W, H, false);
        drawHost(ctx, hostImg, W / 2, H, H * 0.80, 1, false);
        const bubbles = [
          { x: 215, y: 205, w: 320, t: "这杂志质感太高级了！" },
          { x: W - 235, y: 245, w: 370, t: "和普通模板完全不是一个级别" },
          { x: 235, y: 350, w: 330, t: "干货密度拉满，直接收藏 🔥" }
        ];
        bubbles.forEach((b, i) => {
          const bt = backOut(seg(p, 0.08 + i * 0.14, 0.28 + i * 0.14));
          if (bt <= 0.02) return;
          ctx.save(); ctx.translate(b.x, b.y); ctx.scale(bt, bt);
          paperCard(ctx, -b.w / 2, -30, b.w, 60, { bg: i === 0 ? C.yellow : "#FFFFFF", border: C.ink, r: 30 });
          ctx.fillStyle = C.ink; ctx.font = `800 19px ${SANS}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText(b.t, 0, 0);
          ctx.restore();
        });
        const ctaT = backOut(seg(p, 0.50, 0.72));
        if (ctaT > 0.02) {
          const clicked = p > 0.78;
          ctx.save(); ctx.translate(W / 2, H - 104); ctx.scale(ctaT, ctaT);
          paperCard(ctx, -175, -38, 350, 76, { bg: clicked ? C.ink : C.yellow, border: C.ink, r: 38 });
          ctx.fillStyle = clicked ? C.yellow : C.ink; ctx.font = `900 28px ${SANS}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText(clicked ? "✓ 已关注 Kanvis" : "+ 点赞关注不迷路", 0, 0);
          ctx.restore();
        }
        break;
      }

      default: {
        editorialBg(ctx, W, H, false);
        ctx.fillStyle = C.ink; ctx.font = `900 54px ${SANS}`; ctx.textAlign = "center";
        ctx.fillText(shot.title, W / 2, H / 2);
      }
    }

    drawMasthead(ctx, W, shot, isDark);
    ctx.restore();
  }

  let audioCtx = null;
  function playFoley(energy = "中") {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = energy === "高" ? "triangle" : "sine";
      osc.frequency.setValueAtTime(energy === "高" ? 200 : 440, now);
      osc.frequency.exponentialRampToValueAtTime(energy === "高" ? 78 : 720, now + 0.12);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.1, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(now); osc.stop(now + 0.18);
    } catch (_) {}
  }

  window.KanvisEngine = { renderShot, playFoley };
})();
