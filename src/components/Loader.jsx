import React from "react";
import { Film } from "lucide-react";

export default function CinemaLoader({
  message = "Loading...",
  fullScreen = false,
}) {
  return (
    <div className={fullScreen ? "ott_loading_screen" : "ott_inline_loader"}>
      <div className="cinema_loader_card">
        <div className="cinema_loader_ring_wrap">
          <div className="ott_spinner" />
          <div className="cinema_loader_icon">
            <Film size={18} />
          </div>
        </div>

        <div className="cinema_loader_brand">
          <span className="logo_accent">MOVIES</span>HUB
          <span className="logo_tag">PRO</span>
        </div>

        <p className="cinema_loader_text">{message}</p>
        <div className="cinema_loader_bar">
          <span className="cinema_loader_bar_fill" />
        </div>
      </div>
    </div>
  );
}
