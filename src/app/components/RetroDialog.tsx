"use client";

import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, CheckCircle, XCircle, Info } from "lucide-react";

interface RetroDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  type: "confirm" | "success" | "error" | "info";
  onConfirm?: () => void;
  onClose: () => void;
}

export function RetroDialog({
  isOpen,
  title,
  message,
  type,
  onConfirm,
  onClose,
}: RetroDialogProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose} // Click outside to close (optional)
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
          />

          {/* Modal Window */}
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className={`
              relative w-full max-w-md
              bg-[#0a0a0a] border-2
              p-6 rounded-xl shadow-[0_0_50px_rgba(0,0,0,0.5)]
              overflow-hidden
              ${
                type === "error"
                  ? "border-[#DE1A58]"
                  : type === "success"
                  ? "border-[#7CFF00]"
                  : "border-[#F4B342]"
              }
            `}
          >
            {/* Scanline Overlay */}
            <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(0,0,0,0.2)_50%)] bg-[length:100%_4px] pointer-events-none opacity-20" />

            {/* Header */}
            <div className="flex items-center gap-3 mb-4">
              {type === "confirm" && (
                <AlertTriangle className="w-6 h-6 text-[#F4B342]" />
              )}
              {type === "error" && (
                <XCircle className="w-6 h-6 text-[#DE1A58]" />
              )}
              {type === "success" && (
                <CheckCircle className="w-6 h-6 text-[#7CFF00]" />
              )}
              {type === "info" && <Info className="w-6 h-6 text-[#00E5FF]" />}

              <h3
                className={`font-pixel text-lg tracking-widest ${
                  type === "error"
                    ? "text-[#DE1A58]"
                    : type === "success"
                    ? "text-[#7CFF00]"
                    : "text-white"
                }`}
              >
                {title}
              </h3>
            </div>

            {/* Body */}
            <p className="font-sans text-white/80 text-sm leading-relaxed mb-8">
              {message}
            </p>

            {/* Actions */}
            <div className="flex gap-3 justify-end">
              {type === "confirm" ? (
                <>
                  <button
                    onClick={onClose}
                    className="px-4 py-2 font-pixel text-xs text-white/50 hover:text-white transition-colors"
                  >
                    CANCEL
                  </button>
                  <button
                    onClick={() => {
                      if (onConfirm) onConfirm();
                      onClose();
                    }}
                    className="px-6 py-2 bg-[#F4B342] text-black font-pixel text-xs rounded hover:bg-[#e5a63a] transition-all shadow-[0_0_15px_rgba(244,179,66,0.3)]"
                  >
                    CONFIRM
                  </button>
                </>
              ) : (
                <button
                  onClick={onClose}
                  className={`
                    px-6 py-2 font-pixel text-xs rounded text-black transition-all
                    ${
                      type === "error"
                        ? "bg-[#DE1A58] hover:bg-[#b01646]"
                        : type === "success"
                        ? "bg-[#7CFF00] hover:bg-[#65cc00]"
                        : "bg-white hover:bg-gray-200"
                    }
                  `}
                >
                  ACKNOWLEDGE
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}