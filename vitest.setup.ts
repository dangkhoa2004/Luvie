import "@testing-library/jest-dom/vitest";

// jsdom has no canvas: image helpers fall back to the original file there.
HTMLCanvasElement.prototype.getContext = () => null;
