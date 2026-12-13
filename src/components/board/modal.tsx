import { useLayoutEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

type ModalProps = {
  titleId: string;
  className: string;
  onClose: () => void;
  children: ReactNode;
  backdropClassName?: string;
  origin?: DOMRect | null;
  getOrigin?: () => DOMRect | null;
  closing?: boolean;
  onClosed?: () => void;
  closeDisabled?: boolean;
};

export function Modal({ titleId, className, onClose, children, backdropClassName = "", origin, getOrigin, closing = false, onClosed, closeDisabled = false }: ModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const onClosedRef = useRef(onClosed);
  const getOriginRef = useRef(getOrigin);
  onClosedRef.current = onClosed;
  getOriginRef.current = getOrigin;

  useLayoutEffect(() => {
    const previous = document.activeElement;
    modalRef.current?.focus({ preventScroll: true });
    return () => {
      // Wait until React has removed inert from the board.
      queueMicrotask(() => {
        if (previous instanceof HTMLElement && previous.isConnected && document.activeElement === document.body) {
          previous.focus({ preventScroll: true });
        }
      });
    };
  }, []);

  useLayoutEffect(() => {
    const modal = modalRef.current;
    if (!modal || !origin || !origin.width || !origin.height || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const destination = modal.getBoundingClientRect();
    if (!destination.width || !destination.height) return;
    const x = origin.left + origin.width / 2 - (destination.left + destination.width / 2);
    const y = origin.top + origin.height / 2 - (destination.top + destination.height / 2);
    const animation = modal.animate([
      { transform: `translate(${x}px, ${y}px) scale(${origin.width / destination.width}, ${origin.height / destination.height})`, opacity: 0.6 },
      { transform: "translate(0, 0) scale(1, 1)", opacity: 1 },
    ], { duration: 420, easing: "cubic-bezier(.22, 1, .36, 1)" });
    return () => animation.cancel();
  }, [origin]);

  useLayoutEffect(() => {
    if (!closing) return;
    const modal = modalRef.current;
    const backdrop = backdropRef.current;
    if (!modal || !backdrop || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onClosedRef.current?.();
      return;
    }
    const currentStyle = getComputedStyle(modal);
    const currentTransform = currentStyle.transform;
    const currentOpacity = currentStyle.opacity;
    const currentBackdrop = getComputedStyle(backdrop).backgroundColor;
    modal.getAnimations().forEach((animation) => animation.cancel());
    const destination = modal.getBoundingClientRect();
    const target = getOriginRef.current ? getOriginRef.current() : origin;
    const hasOrigin = target && target.width > 0 && target.height > 0 && destination.width > 0 && destination.height > 0;
    const transform = hasOrigin
      ? `translate(${target.left + target.width / 2 - (destination.left + destination.width / 2)}px, ${target.top + target.height / 2 - (destination.top + destination.height / 2)}px) scale(${target.width / destination.width}, ${target.height / destination.height})`
      : "scale(0.97)";
    const options = { duration: 300, easing: "cubic-bezier(.4, 0, 1, 1)", fill: "forwards" as const };
    const animation = modal.animate([{ transform: currentTransform, opacity: currentOpacity }, { transform, opacity: 0 }], options);
    const fade = backdrop.animate([{ backgroundColor: currentBackdrop }, { backgroundColor: "transparent" }], options);
    animation.onfinish = () => onClosedRef.current?.();
    return () => { animation.cancel(); fade.cancel(); };
  }, [closing, origin]);

  return (
    <div ref={backdropRef} className={`modal-backdrop ${backdropClassName}`} onMouseDown={() => { if (!closeDisabled) onClose(); }}>
      <div
        ref={modalRef}
        className={className}
        role="dialog"
        tabIndex={-1}
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button type="button" className="modal-close" aria-label="Zatvori" onClick={onClose} disabled={closeDisabled}>
          <X size={20} />
        </button>
        {children}
      </div>
    </div>
  );
}
