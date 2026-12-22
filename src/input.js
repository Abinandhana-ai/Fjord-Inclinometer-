import { CONFIG } from "./config.js";

/**
 * Handles keyboard and on-screen pointer/touch input.
 */
export class InputManager {
  constructor({ onDampen, onPause, buttons = {} } = {}) {
    this.state = {
      left: false,
      right: false,
      up: false,
      down: false,
    };
    this.onDampen = onDampen || (() => {});
    this.onPause = onPause || (() => {});
    this.buttons = buttons;
    this._cleanups = [];

    this._bindKeyboard();
    this._bindButtons();
  }

  _bindKeyboard() {
    const onKeyDown = (e) => {
      if (CONFIG.INPUT.LEFT_KEYS.includes(e.code)) {
        this.state.left = true;
      } else if (CONFIG.INPUT.RIGHT_KEYS.includes(e.code)) {
        this.state.right = true;
      } else if (CONFIG.INPUT.UP_KEYS.includes(e.code)) {
        this.state.up = true;
      } else if (CONFIG.INPUT.DOWN_KEYS.includes(e.code)) {
        this.state.down = true;
      } else if (CONFIG.INPUT.DAMPEN_KEYS.includes(e.code)) {
        if (!e.repeat) {
          e.preventDefault();
          this.onDampen();
        }
      } else if (CONFIG.INPUT.PAUSE_KEYS.includes(e.code)) {
        if (!e.repeat) {
          this.onPause();
        }
      }
    };

    const onKeyUp = (e) => {
      if (CONFIG.INPUT.LEFT_KEYS.includes(e.code)) {
        this.state.left = false;
      } else if (CONFIG.INPUT.RIGHT_KEYS.includes(e.code)) {
        this.state.right = false;
      } else if (CONFIG.INPUT.UP_KEYS.includes(e.code)) {
        this.state.up = false;
      } else if (CONFIG.INPUT.DOWN_KEYS.includes(e.code)) {
        this.state.down = false;
      }
    };

    const onBlur = () => {
      this.state.left = false;
      this.state.right = false;
      this.state.up = false;
      this.state.down = false;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    this._cleanups.push(() => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    });
  }

  _bindButtons() {
    const bindHold = (el, key) => {
      if (!el) return;
      const down = (e) => {
        e.preventDefault();
        this.state[key] = true;
      };
      const up = () => {
        this.state[key] = false;
      };
      el.addEventListener("pointerdown", down);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointerleave", up);
      el.addEventListener("pointercancel", up);
      this._cleanups.push(() => {
        el.removeEventListener("pointerdown", down);
        el.removeEventListener("pointerup", up);
        el.removeEventListener("pointerleave", up);
        el.removeEventListener("pointercancel", up);
      });
    };

    bindHold(this.buttons.left, "left");
    bindHold(this.buttons.right, "right");
    bindHold(this.buttons.up, "up");
    bindHold(this.buttons.down, "down");

    if (this.buttons.dampen) {
      const onClick = () => this.onDampen();
      this.buttons.dampen.addEventListener("click", onClick);
      this._cleanups.push(() => {
        this.buttons.dampen.removeEventListener("click", onClick);
      });
    }
  }

  getState() {
    return { ...this.state };
  }

  destroy() {
    for (const cleanup of this._cleanups) {
      cleanup();
    }
    this._cleanups = [];
  }
}
