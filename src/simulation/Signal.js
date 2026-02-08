export class Signal {
    constructor(width = 1, initialValue = 0) {
      if (!Number.isInteger(width) || width < 1) {
        throw new Error(`Signal width must be a positive integer, got ${width}`);
      }
  
      this.width = width;
      this.mask = width >= 32 ? 0xFFFFFFFF : ((1 << width) - 1);
  
      this.value = 0;
      this.set(initialValue);
    }
  
    static unknown(width = 1) {
      const s = new Signal(width, 0);
      s.value = null;
      return s;
    }
  
    isUnknown() {
      return this.value === null;
    }
  
    clone() {
      const s = new Signal(this.width, 0);
      s.value = this.value;
      return s;
    }
  
    /**
     * Sets signal value.
     * - Accepts: number, boolean, null (unknown)
     */
    set(v) {
      if (v === null) {
        this.value = null;
        return;
      }
  
      if (typeof v === "boolean") {
        this.value = (v ? 1 : 0) & this.mask;
        return;
      }
  
      if (typeof v === "number" && Number.isFinite(v)) {
        // Force int, apply mask
        this.value = (v | 0) & this.mask;
        return;
      }
  
      throw new Error(`Invalid signal value: ${v}`);
    }
  
    get() {
      return this.value;
    }

    getBool() {
      if (this.isUnknown()) return null;
      return (this.value & 1) === 1;
    }
  
    toBinaryString() {
      if (this.isUnknown()) return "X".repeat(this.width);
      return this.value.toString(2).padStart(this.width, "0");
    }
  
    static _checkCompat(a, b) {
      if (a.width !== b.width) {
        throw new Error(`Signal width mismatch: ${a.width} vs ${b.width}`);
      }
    }
  
    static and(a, b) {
      Signal._checkCompat(a, b);
      if (a.isUnknown() || b.isUnknown()) return Signal.unknown(a.width);
      return new Signal(a.width, (a.value & b.value) & a.mask);
    }
  
    static or(a, b) {
      Signal._checkCompat(a, b);
      if (a.isUnknown() || b.isUnknown()) return Signal.unknown(a.width);
      return new Signal(a.width, (a.value | b.value) & a.mask);
    }
  
    static xor(a, b) {
      Signal._checkCompat(a, b);
      if (a.isUnknown() || b.isUnknown()) return Signal.unknown(a.width);
      return new Signal(a.width, (a.value ^ b.value) & a.mask);
    }
  
    static not(a) {
      if (a.isUnknown()) return Signal.unknown(a.width);
      return new Signal(a.width, (~a.value) & a.mask);
    }

    static fromBits(bits) {
      let v = 0;
      for (let i = 0; i < bits.length; i++) {
        if (bits[i] === null) return Signal.unknown(bits.length);
        if (bits[i]) v |= (1 << i);
      }
      return new Signal(bits.length, v);
    }
  }
  