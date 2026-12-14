"use client";

import { useEffect, useRef } from "react";
import type * as THREE_NS from "three";
import { OFFICE_TEAMS, type OfficeAgentRow } from "@/lib/office/team";
import { cn } from "@/lib/utils";

/**
 * Оффисын 3D зураглал — тайван, дээрээс харсан загвар. Баг бүр өөрийн хэсэгт, агент бүр ширээндээ.
 * Дэлгэц нь асаалттай = агент яг одоо ажиллаж байна. Нэрийн шошгон дээрх тоо = таныг хүлээж буй ноорог.
 * Тоглоомын удирдлага байхгүй: зөвхөн харах, агент сонгох.
 */

/** Багийн хэсгийн төв ба ширээ хоорондын зай (дэлхийн нэгжээр) */
const POD: Record<string, { x: number; z: number }> = {
  Баг: { x: 0, z: -4.5 },
  Маркетинг: { x: -5.6, z: -0.4 },
  Софтвер: { x: 4.4, z: -0.4 },
  Бизнес: { x: 0, z: 4.6 },
};
const GAP = 2.5;

function layout(agents: OfficeAgentRow[]) {
  const out = new Map<string, { x: number; z: number }>();
  const pods: { team: string; x: number; z: number; w: number }[] = [];
  const teams = [...OFFICE_TEAMS, ...new Set(agents.map((a) => a.team).filter((t) => !(OFFICE_TEAMS as readonly string[]).includes(t)))];
  teams.forEach((team, ti) => {
    const list = agents.filter((a) => a.team === team);
    if (!list.length) return;
    const c = POD[team] ?? { x: -8 + ti * 4, z: 9 };
    list.forEach((a, i) => out.set(a.id, { x: c.x + (i - (list.length - 1) / 2) * GAP, z: c.z }));
    pods.push({ team, x: c.x, z: c.z, w: list.length * GAP + 0.6 });
  });
  return { desks: out, pods };
}

export function Office3D({
  agents,
  pendingBy,
  selected,
  onSelect,
  links,
  className,
}: {
  /** Агентууд болон хүмүүс (team = «Баг») — бүгд нэг оффист сууна */
  agents: OfficeAgentRow[];
  /** Одоо явж буй ажлын дамжуулалт: хэнээс хэнд. Ширээ хооронд нуман шугамаар харагдана */
  links?: { from: string; to: string }[];
  pendingBy: Record<string, number>;
  selected: string | null;
  onSelect: (id: string) => void;
  className?: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef(new Map<string, HTMLElement>());
  const podLabels = useRef(new Map<string, HTMLElement>());
  const podList = layout(agents).pods;
  const live = useRef({ agents, selected, onSelect, links });
  live.current = { agents, selected, onSelect, links };
  const linkKey = (links ?? []).map((l) => `${l.from}>${l.to}`).join(",");
  const api = useRef<{ sync: () => void } | null>(null);
  const ids = agents.map((a) => a.id).join(",");

  useEffect(() => {
    let dispose = () => {};
    let dead = false;
    void import("three").then((THREE: typeof THREE_NS) => {
      if (dead || !wrap.current || !canvas.current) return;
      const el = wrap.current;
      const renderer = new THREE.WebGLRenderer({ canvas: canvas.current, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const scene = new THREE.Scene();
      const cam = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 100);
      const target = new THREE.Vector3(0, 0, 1.6);
      // Урдаас, дээрээс ташуу харна: ширээний эгнээ дэлгэцэнд хөндлөн тэгш харагдаж, нэрс давхцахгүй
      cam.position.set(target.x, 11.5, target.z + 16);
      cam.lookAt(target);

      const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8f9c, 1.15);
      const sun = new THREE.DirectionalLight(0xffffff, 1.5);
      sun.position.set(-7, 14, 5);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 40 });
      sun.shadow.radius = 4;
      scene.add(hemi, sun);

      const mat = (color: number | string, extra: THREE_NS.MeshStandardMaterialParameters = {}) =>
        new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...extra });
      const M = {
        floor: mat(0xeceae4),
        rug: mat(0xdfe5f3),
        wall: mat(0xf7f5f0),
        oak: mat(0xd8b98a, { roughness: 0.6 }),
        steel: mat(0x2b303b, { roughness: 0.5 }),
        chair: mat(0x3a4150),
        skin: mat(0xf0d9c4),
        pot: mat(0xb9836a),
        leaf: mat(0x4f9d69),
      };
      const box = (w: number, h: number, d: number, m: THREE_NS.Material, x = 0, y = 0, z = 0, shadow = true) => {
        const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
        o.position.set(x, y, z);
        o.castShadow = shadow;
        o.receiveShadow = true;
        return o;
      };

      // Шал, арын хоёр хана
      const floor = box(21, 0.2, 15.5, M.floor, 0, -0.1, 1.6, false);
      scene.add(floor, box(21, 1.5, 0.2, M.wall, 0, 0.75, -6.25), box(0.2, 1.5, 15.5, M.wall, -10.6, 0.75, 1.6));

      const { desks, pods } = layout(live.current.agents);
      for (const p of pods) scene.add(box(p.w, 0.04, 3.1, M.rug, p.x, 0.02, p.z + 0.25, false));
      // Ургамал — буланд
      for (const [x, z] of [[-9.6, -5.3], [9.6, -5.3], [-9.6, 8.4], [9.6, 8.4]] as const) {
        const g = new THREE.Group();
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.45, 16), M.pot);
        pot.position.y = 0.225;
        const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), M.leaf);
        leaf.position.y = 0.95;
        pot.castShadow = leaf.castShadow = true;
        g.add(pot, leaf);
        g.position.set(x, 0, z);
        scene.add(g);
      }

      // Ширээ + агент
      type Seat = { id: string; group: THREE_NS.Group; screen: THREE_NS.MeshStandardMaterial; ring: THREE_NS.Mesh; head: THREE_NS.Vector3; body: THREE_NS.Mesh };
      const seats: Seat[] = [];
      const pick: THREE_NS.Object3D[] = [];
      for (const a of live.current.agents) {
        const pos = desks.get(a.id);
        if (!pos) continue;
        const g = new THREE.Group();
        g.position.set(pos.x, 0, pos.z);
        g.add(box(1.7, 0.07, 0.85, M.oak, 0, 0.74, 0));
        for (const [lx, lz] of [[-0.78, -0.36], [0.78, -0.36], [-0.78, 0.36], [0.78, 0.36]] as const) g.add(box(0.05, 0.72, 0.05, M.steel, lx, 0.36, lz));
        g.add(box(0.06, 0.2, 0.06, M.steel, 0, 0.87, -0.22), box(0.78, 0.46, 0.04, M.steel, 0, 1.18, -0.22));
        const screen = mat(0x1d2330, { emissive: new THREE.Color(a.hex), emissiveIntensity: 0, roughness: 0.3 });
        g.add(box(0.72, 0.4, 0.01, screen, 0, 1.18, -0.195, false));
        g.add(box(0.5, 0.02, 0.18, M.steel, 0, 0.79, 0.12, false));
        // Сандал, хүн
        g.add(box(0.5, 0.06, 0.5, M.chair, 0, 0.46, 0.78), box(0.5, 0.55, 0.06, M.chair, 0, 0.76, 1.03), box(0.06, 0.44, 0.06, M.steel, 0, 0.22, 0.78));
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.21, 0.36, 6, 16), mat(a.hex, { roughness: 0.7 }));
        body.position.set(0, 0.86, 0.74);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 24, 16), M.skin);
        head.position.set(0, 1.42, 0.72);
        body.castShadow = head.castShadow = true;
        g.add(body, head);
        // Сонгогдсон агентын шалан дээрх цагираг
        const ring = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.16, 48), new THREE.MeshBasicMaterial({ color: a.hex, transparent: true, opacity: 0.9 }));
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(0, 0.05, 0.35);
        ring.visible = false;
        g.add(ring);
        // Дарахад барих үл үзэгдэх хайрцаг
        const hit = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.7, 2), new THREE.MeshBasicMaterial({ visible: false }));
        hit.position.set(0, 0.85, 0.35);
        hit.userData.id = a.id;
        g.add(hit);
        pick.push(hit);
        scene.add(g);
        seats.push({ id: a.id, group: g, screen, ring, head: new THREE.Vector3(pos.x, 1.95, pos.z + 0.72), body });
      }

      // Ажил дамжуулалтын нуман шугам — sync() бүрт дахин зурна
      const linkGroup = new THREE.Group();
      scene.add(linkGroup);
      const drawLinks = () => {
        for (const o of [...linkGroup.children]) {
          const m = o as THREE_NS.Mesh;
          m.geometry.dispose();
          (m.material as THREE_NS.Material).dispose();
          linkGroup.remove(o);
        }
        const seen = new Set<string>();
        for (const l of live.current.links ?? []) {
          const a = seats.find((s) => s.id === l.from);
          const b = seats.find((s) => s.id === l.to);
          const key = `${l.from}>${l.to}`;
          if (!a || !b || a === b || seen.has(key)) continue;
          seen.add(key);
          const p0 = new THREE.Vector3(a.head.x, 1.75, a.head.z);
          const p1 = new THREE.Vector3(b.head.x, 1.75, b.head.z);
          const mid = p0.clone().add(p1).multiplyScalar(0.5);
          mid.y = 2.6 + p0.distanceTo(p1) * 0.22;
          const curve = new THREE.QuadraticBezierCurve3(p0, mid, p1);
          const color = (a.body.material as THREE_NS.MeshStandardMaterial).color;
          const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.035, 6), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 }));
          // Хүлээн авагч талд жижиг бөмбөлөг = чиглэл
          const tip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), new THREE.MeshBasicMaterial({ color }));
          tip.position.copy(curve.getPoint(0.94));
          linkGroup.add(tube, tip);
        }
      };

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let dirty = true;
      let anyWorking = false;

      const theme = () => {
        const dark = document.documentElement.classList.contains("dark");
        M.floor.color.set(dark ? 0x232838 : 0xeceae4);
        M.rug.color.set(dark ? 0x2e3854 : 0xdfe5f3);
        M.wall.color.set(dark ? 0x2c3245 : 0xf7f5f0);
        M.oak.color.set(dark ? 0x9c7f58 : 0xd8b98a);
        hemi.intensity = dark ? 0.9 : 1.15;
        sun.intensity = dark ? 1.1 : 1.5;
        dirty = true;
      };
      const sync = () => {
        const { agents: list, selected: sel } = live.current;
        anyWorking = false;
        for (const s of seats) {
          const a = list.find((x) => x.id === s.id);
          const working = a?.status === "working";
          anyWorking ||= working;
          s.screen.emissiveIntensity = working ? 1.6 : 0.12;
          s.ring.visible = sel === s.id;
        }
        drawLinks();
        dirty = true;
      };
      api.current = { sync };

      const size = () => {
        const w = el.clientWidth;
        const h = el.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        // Оффис бүхэлдээ багтах хамгийн бага харагдац
        const halfW = 11.3;
        const halfH = 6.4;
        const k = Math.max(halfW / (w / h), halfH);
        cam.left = -k * (w / h);
        cam.right = k * (w / h);
        cam.top = k;
        cam.bottom = -k;
        cam.updateProjectionMatrix();
        dirty = true;
      };

      const v = new THREE.Vector3();
      const place = () => {
        const w = el.clientWidth;
        const h = el.clientHeight;
        for (const s of seats) {
          const node = labels.current.get(s.id);
          if (!node) continue;
          v.copy(s.head).project(cam);
          node.style.transform = `translate(-50%, -100%) translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`;
        }
        // Хэлтсийн нэр — хивсний урд зүүн буланд
        for (const p of pods) {
          const node = podLabels.current.get(p.team);
          if (!node) continue;
          v.set(p.x - p.w / 2 + 0.15, 0.05, p.z + 1.7).project(cam);
          node.style.transform = `translate(0, -100%) translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`;
        }
      };

      let raf = 0;
      const t0 = performance.now();
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        const animate = anyWorking && !reduced;
        if (!dirty && !animate) return;
        if (animate) {
          const t = (now - t0) / 1000;
          for (const s of seats) {
            if (s.screen.emissiveIntensity > 1) {
              s.screen.emissiveIntensity = 1.35 + Math.sin(t * 3 + s.group.position.x) * 0.3;
              s.body.position.y = 0.86 + Math.sin(t * 2 + s.group.position.x) * 0.012;
            }
          }
        }
        renderer.render(scene, cam);
        place();
        dirty = false;
      };

      const ray = new THREE.Raycaster();
      const ndc = new THREE.Vector2();
      const at = (e: PointerEvent) => {
        const r = canvas.current!.getBoundingClientRect();
        ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        ray.setFromCamera(ndc, cam);
        return ray.intersectObjects(pick)[0]?.object.userData.id as string | undefined;
      };
      const onClick = (e: PointerEvent) => {
        const id = at(e);
        if (id) live.current.onSelect(id);
      };
      const onMove = (e: PointerEvent) => {
        canvas.current!.style.cursor = at(e) ? "pointer" : "default";
      };
      canvas.current.addEventListener("pointerup", onClick);
      canvas.current.addEventListener("pointermove", onMove);

      const ro = new ResizeObserver(size);
      ro.observe(el);
      const mo = new MutationObserver(theme);
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
      theme();
      size();
      sync();
      raf = requestAnimationFrame(frame);

      const cv = canvas.current;
      dispose = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        mo.disconnect();
        cv.removeEventListener("pointerup", onClick);
        cv.removeEventListener("pointermove", onMove);
        scene.traverse((o) => {
          const m = o as THREE_NS.Mesh;
          m.geometry?.dispose();
          const mm = m.material as THREE_NS.Material | THREE_NS.Material[] | undefined;
          if (Array.isArray(mm)) mm.forEach((x) => x.dispose());
          else mm?.dispose();
        });
        renderer.dispose();
        api.current = null;
      };
    });
    return () => {
      dead = true;
      dispose();
    };
    // Агентын жагсаалт өөрчлөгдвөл л дүр зургийг дахин барина
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids]);

  useEffect(() => {
    api.current?.sync();
  }, [agents, selected, linkKey]);

  return (
    <div ref={wrap} className={cn("relative overflow-hidden rounded-[1.75rem] border border-line bg-surface", className)}>
      <canvas ref={canvas} className="absolute inset-0 block size-full" aria-label="Агентын оффисын 3D зураглал" />
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {podList.map((p) => (
          <span
            key={p.team}
            ref={(node) => {
              if (node) podLabels.current.set(p.team, node);
              else podLabels.current.delete(p.team);
            }}
            className="absolute top-0 left-0 hidden text-[11px] font-semibold tracking-wide text-zinc-500 uppercase will-change-transform sm:block"
          >
            {p.team}
          </span>
        ))}
        {agents.map((a) => {
          const n = pendingBy[a.id] ?? 0;
          return (
            <button
              key={a.id}
              ref={(node) => {
                if (node) labels.current.set(a.id, node);
                else labels.current.delete(a.id);
              }}
              onClick={() => onSelect(a.id)}
              className={cn(
                "pointer-events-auto absolute top-0 left-0 flex cursor-pointer items-center gap-1.5 rounded-full border bg-surface-solid px-2.5 py-1 text-xs font-medium whitespace-nowrap shadow-sm transition-colors will-change-transform",
                selected === a.id ? "border-neutral-900 dark:border-white" : "border-line",
              )}
            >
              <span className={cn("size-2 rounded-full", a.status === "working" && "animate-pulse")} style={{ background: a.status === "working" ? a.hex : "#a1a1aa" }} />
              <span className="sm:hidden">{selected === a.id ? a.name : a.name.slice(0, 1)}</span>
              <span className="hidden sm:inline">{a.name}</span>
              {n > 0 && <span className="tabular rounded-full bg-neutral-900 px-1.5 text-[10px] leading-4 text-white dark:bg-white dark:text-neutral-900">{n}</span>}
            </button>
          );
        })}
      </div>
      <div className="pointer-events-none absolute bottom-3 left-4 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-zinc-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-brand-500" /> Дэлгэц асаалттай = ажиллаж байна
        </span>
        {(links?.length ?? 0) > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded-full bg-zinc-500" /> Шугам = ажил дамжуулж байна
          </span>
        )}
        {Object.keys(pendingBy).length > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <span className="rounded-full bg-neutral-900 px-1.5 text-[10px] leading-4 text-white dark:bg-white dark:text-neutral-900">3</span> Хүлээгдэж буй ажил
          </span>
        )}
      </div>
    </div>
  );
}
