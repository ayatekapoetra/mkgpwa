import { useEffect, useState } from 'react';

/** Bagian yang sedang dibaca: judul terakhir yang sudah melewati tepi atas. Di ujung halaman = bagian terakhir. */
export default function useActiveSection(ids) {
  const key = ids.join(' ');
  const [active, setActive] = useState(ids[0] || null);

  useEffect(() => {
    const list = key ? key.split(' ') : [];
    let frame = 0;
    const update = () => {
      frame = 0;
      const root = document.documentElement;
      if (window.scrollY > 0 && window.scrollY + window.innerHeight >= root.scrollHeight - 2) {
        setActive(list[list.length - 1] || null);
        return;
      }
      const passed = list.filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= 120);
      setActive(passed[passed.length - 1] || list[0] || null);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [key]);

  return active;
}
