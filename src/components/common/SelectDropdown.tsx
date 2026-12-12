import React, { useState, useRef, useEffect, useCallback } from "react";
import { ChevronDown, Check } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

export interface SelectDropdownOption<T extends string | number = string> {
  value: T;
  label: string;
  shortLabel?: string;
  desc?: string;
  icon?: React.ReactNode;
}

export interface SelectDropdownProps<T extends string | number = string> {
  value: T;
  onChange: (value: T) => void;
  options: SelectDropdownOption<T>[];
  label?: string;
  icon?: React.ReactNode;
  menuHeader?: string;
  size?: "xs" | "sm" | "md";
  align?: "left" | "right";
  width?: string;
  className?: string;
  buttonClassName?: string;
  menuClassName?: string;
  disabled?: boolean;
}

export function SelectDropdown<T extends string | number = string>({
  value,
  onChange,
  options,
  label,
  icon,
  menuHeader,
  size = "sm",
  align = "right",
  width = "w-60",
  className = "",
  buttonClassName = "",
  menuClassName = "",
  disabled = false,
}: SelectDropdownProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selectedOption = options.find((opt) => opt.value === value) || options[0];

  const handleClose = useCallback(() => {
    setIsOpen(false);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        handleClose();
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        handleClose();
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const currentIndex = options.findIndex((o) => o.value === value);
        const delta = event.key === "ArrowDown" ? 1 : -1;
        const nextIndex = (currentIndex + delta + options.length) % options.length;
        onChange(options[nextIndex].value);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, handleClose, onChange, options, value]);

  // Size styling variants
  const sizeStyles = {
    xs: {
      button: "px-2 py-0.5 text-[11px] rounded-md gap-1.5",
      iconSize: "w-3 h-3",
      chevronSize: "w-3 h-3",
    },
    sm: {
      button: "px-2.5 py-1 text-xs rounded-lg gap-2",
      iconSize: "w-3.5 h-3.5",
      chevronSize: "w-3.5 h-3.5",
    },
    md: {
      button: "px-3 py-1.5 text-xs rounded-xl gap-2",
      iconSize: "w-4 h-4",
      chevronSize: "w-4 h-4",
    },
  }[size];

  return (
    <div ref={containerRef} className={`relative inline-block text-left ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex items-center justify-between font-mono ui-press border cursor-pointer select-none disabled:opacity-40 disabled:cursor-not-allowed ${
          sizeStyles.button
        } ${
          isOpen
            ? "bg-white/12 text-white border-accent shadow-lg"
            : "bg-[var(--ui-field-bg)] hover:bg-[var(--ui-field-hover)] text-neutral-200 hover:text-white border-[var(--ui-field-border)] hover:border-white/25 shadow-sm"
        } ${buttonClassName}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          {icon && <span className={`text-neutral-400 shrink-0 ${sizeStyles.iconSize}`}>{icon}</span>}
          {label && <span className="text-neutral-400 text-[11px] font-sans shrink-0">{label}</span>}
          <span className="font-semibold text-white tracking-tight truncate">
            {selectedOption?.shortLabel || selectedOption?.label || String(value)}
          </span>
        </div>
        <ChevronDown
          className={`text-neutral-400 transition-transform duration-150 ease-[var(--ease-entrance)] shrink-0 ml-1.5 ${
            sizeStyles.chevronSize
          } ${isOpen ? "rotate-180 text-white" : ""}`}
        />
      </button>

      {/* Trigger-Anchored Popover Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            role="listbox"
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{
              opacity: 0,
              scale: 0.95,
              y: -3,
              transition: { duration: 0.13, ease: [0.32, 0, 0.67, 0] },
            }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={`absolute top-full mt-1.5 ui-popover p-1.5 z-50 ${
              align === "right" ? "right-0 origin-top-right" : "left-0 origin-top-left"
            } ${width} ${menuClassName}`}
          >
            {menuHeader && (
              <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-neutral-400 font-semibold border-b border-white/[0.08] mb-1">
                {menuHeader}
              </div>
            )}

            <div className="max-h-60 overflow-y-auto space-y-0.5 custom-scrollbar">
              {options.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(opt.value);
                      handleClose();
                    }}
                    className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-lg text-left ui-press cursor-pointer select-none ${
                      isSelected
                        ? "bg-white/12 text-white border border-white/20"
                        : "text-neutral-300 hover:text-white hover:bg-white/[0.08] border border-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {opt.icon && <span className="shrink-0 text-neutral-400">{opt.icon}</span>}
                      <div className="flex flex-col min-w-0">
                        <span
                          className={`text-xs ${
                            isSelected ? "font-bold text-white" : "font-medium text-neutral-200"
                          }`}
                        >
                          {opt.label}
                        </span>
                        {opt.desc && (
                          <span className="text-[10px] font-mono text-neutral-400 truncate">
                            {opt.desc}
                          </span>
                        )}
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-accent shrink-0 stroke-[2.5]" />
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

