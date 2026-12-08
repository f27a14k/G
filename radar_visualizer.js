/**
 * Offline Canvas Radar Visualizer for Context Readiness
 * Renders real-time spatial-temporal lock alignment without external assets.
 */
class RadarVisualizer {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext("2d");
    this.angle = 0;
    this.status = "IDLE";
    this.animate();
  }

  setStatus(status) {
    this.status = status;
  }

  drawGrid() {
    const { width, height } = this.canvas;
    const cx = width / 2;
    const cy = height / 2;
    const maxR = Math.min(cx, cy) - 10;

    this.ctx.strokeStyle = this.status === "UNLOCKED" ? "#10b981" : 
                           this.status === "DENIED" ? "#ef4444" : "#38bdf8";
    this.ctx.lineWidth = 1;

    [0.33, 0.66, 1.0].forEach(ratio => {
      this.ctx.beginPath();
      this.ctx.arc(cx, cy, maxR * ratio, 0, Math.PI * 2);
      this.ctx.stroke();
    });

    this.ctx.beginPath();
    this.ctx.moveTo(cx - maxR, cy);
    this.ctx.lineTo(cx + maxR, cy);
    this.ctx.moveTo(cx, cy - maxR);
    this.ctx.lineTo(cx, cy + maxR);
    this.ctx.stroke();
  }

  animate() {
    const { width, height } = this.canvas;
    const cx = width / 2;
    const cy = height / 2;
    const maxR = Math.min(cx, cy) - 10;

    this.ctx.fillStyle = "rgba(15, 23, 42, 0.25)";
    this.ctx.fillRect(0, 0, width, height);

    this.drawGrid();

    this.ctx.save();
    this.ctx.translate(cx, cy);
    this.ctx.rotate(this.angle);
    this.ctx.beginPath();
    this.ctx.moveTo(0, 0);
    this.ctx.lineTo(maxR, 0);
    this.ctx.strokeStyle = this.status === "UNLOCKED" ? "#34d399" : "#7dd3fc";
    this.ctx.lineWidth = 2;
    this.ctx.stroke();
    this.ctx.restore();

    this.angle = (this.angle + 0.04) % (Math.PI * 2);
    requestAnimationFrame(() => this.animate());
  }
}

window.RadarVisualizer = RadarVisualizer;
