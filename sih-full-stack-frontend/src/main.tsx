import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter } from "react-router-dom"
import { Provider } from "react-redux";
import { store } from "./store/store";
import App from "./App";
import "./index.css";

const container = document.getElementById("root")

if (!container) {
  throw new Error("Root element not found. Make sure you have <div id='root'></div> in index.html")
}

createRoot(container).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  </StrictMode>
);