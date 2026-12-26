// Shared motion settings: one calm reveal for the whole site.
export const ease = [0.16, 1, 0.3, 1];

export const reveal = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.9, ease } },
};

export const stagger = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08, delayChildren: 0.02 } },
};

// Reveal a little before the element is fully on screen, only once
export const vp = { once: true, margin: '0px 0px -60px 0px' };
