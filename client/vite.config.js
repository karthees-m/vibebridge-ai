import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 600,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "react",
              test: /[\\/]node_modules[\\/](react|react-dom)[\\/]/
            },
            {
              name: "firebase",
              test: /[\\/]node_modules[\\/]firebase[\\/]/
            }
          ]
        }
      }
    }
  }
});