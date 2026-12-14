/* Aviso institucional compartido por sitio público y portales. */
(() => {
  const init = () => {
    if (document.getElementById("aviso-propiedad-institucional")) return;
    const style = document.createElement("style");
    style.textContent = `
      #aviso-propiedad-institucional { display:inline-flex; align-items:center; justify-content:center; text-align:center; margin:0; padding:0; font-size:inherit; line-height:inherit; color:inherit; vertical-align:baseline; }\n      #aviso-propiedad-institucional.aviso-separado::before { content:"·"; margin:0 12px; opacity:.65; }
      #aviso-propiedad-institucional button { color:inherit; font:inherit; text-decoration:underline; text-underline-offset:3px; border:0; background:transparent; cursor:pointer; }
      .footer .eetp-footer-legal { display:flex; align-items:center; justify-content:center; flex-wrap:wrap; gap:0; margin:12px 0 0; color:#8fa8c8; font-size:.78rem; line-height:1.5; }
      .footer .eetp-footer-legal > .eetp-enlace-privacidad, .footer .eetp-footer-legal #aviso-propiedad-institucional > button { display:inline-block; margin:0; padding:4px 12px; color:inherit; font:inherit; text-decoration:none; }
      .footer .eetp-footer-legal #aviso-propiedad-institucional { border-left:1px solid #8fa8c880; }
      .footer .eetp-footer-legal > .eetp-enlace-privacidad:hover, .footer .eetp-footer-legal #aviso-propiedad-institucional > button:hover { text-decoration:underline; color:#fff; }
      .footer .eetp-footer-legal button:focus-visible { outline:2px solid currentColor; outline-offset:2px; }
      .portal-footer .eetp-footer-copyright { display:flex; align-items:baseline; flex-wrap:wrap; min-width:0; text-align:left; color:inherit; font:inherit; }
      .portal-footer .eetp-footer-copyright #aviso-propiedad-institucional { flex:none; }
      .portal-footer .eetp-footer-copyright #aviso-propiedad-institucional.aviso-en-linea::before { content:"|"; margin:0 8px; opacity:.7; }
      .portal-footer .eetp-footer-copyright #aviso-propiedad-institucional > button { display:inline-block; margin:0; padding:2px 0; color:inherit; font:inherit; text-decoration:none; white-space:nowrap; }
      .portal-footer .eetp-footer-copyright #aviso-propiedad-institucional > button:hover { text-decoration:underline; }
      .portal-footer .eetp-footer-legal, .eetp-footer-legal-individual { display:flex; flex:0 0 100%; width:100%; align-items:center; justify-content:center; text-align:center; color:#536b86; font-size:.78rem; line-height:1.5; }
      .login-legal .eetp-footer-legal { margin-top:8px; }
      html[data-public-theme="dark"] :is(.portal-footer .eetp-footer-legal, .eetp-footer-legal-individual) { color:#8fa8c8; }
      :is(.portal-footer .eetp-footer-legal, .eetp-footer-legal-individual) #aviso-propiedad-institucional > button { display:inline-block; margin:0; padding:4px 12px; color:inherit; font:inherit; text-decoration:none; }
      :is(.portal-footer .eetp-footer-legal, .eetp-footer-legal-individual) #aviso-propiedad-institucional > button:hover { text-decoration:underline; }
      #aviso-propiedad-institucional button:focus-visible { outline:2px solid currentColor; outline-offset:2px; }
      #aviso-propiedad-institucional dialog { position:fixed; inset:0; margin:auto; width:min(92vw,510px); max-height:85vh; padding:26px; border-radius:14px; border:1px solid #6583a5; background:#fff; color:#142b46; box-shadow:0 16px 48px #0005; text-align:left; }
      .portal-footer .eetp-footer-copyright #aviso-propiedad-institucional dialog { box-sizing:border-box; max-width:calc(100vw - 24px); white-space:normal; overflow-wrap:anywhere; font-size:1rem; line-height:1.5; }
      .portal-footer .eetp-footer-copyright #aviso-propiedad-institucional dialog p { white-space:normal; overflow-wrap:anywhere; }
      #aviso-propiedad-institucional dialog::backdrop { background:rgba(2,12,29,.75); }
      #aviso-propiedad-institucional dialog h2 { font-size:1.3rem; margin:0 0 14px; color:inherit; }
      #aviso-propiedad-institucional dialog p { margin:0 0 20px; color:inherit; line-height:1.7; }
      #aviso-propiedad-institucional .aviso-cerrar { display:block; margin-left:auto; padding:9px 18px; border-radius:8px; background:#1557a8; color:#fff; text-decoration:none; font-weight:700; }
      html[data-public-theme="dark"] #aviso-propiedad-institucional dialog { background:#192f4b; color:#f0f6ff; border-color:#587698; }
    `;
    document.head.appendChild(style);
    const wrapper = document.createElement("div");
    wrapper.id = "aviso-propiedad-institucional";
    const open = document.createElement("button");
    open.type = "button";
    open.textContent = "Acerca de";
    open.setAttribute("aria-label", "Acerca del portal y su propiedad intelectual");
    const dialog = document.createElement("dialog");
    dialog.setAttribute("aria-label", "Acerca del Portal Institucional");
    const title = document.createElement("h2");
    title.textContent = "Acerca del Portal Institucional";
    const text = document.createElement("p");
    text.textContent = "Los contenidos, materiales y desarrollos propios publicados en este portal pertenecen a la E.E.T.P. N° 495 «Malvinas Argentinas». Su reproducción, distribución o utilización sin autorización, fuera de los usos permitidos por la ley, puede dar lugar a responsabilidades conforme a la Ley N° 11.723 de Propiedad Intelectual y demás normativa aplicable.";
    const close = document.createElement("button");
    close.type = "button";
    close.className = "aviso-cerrar";
    close.textContent = "Cerrar";
    close.addEventListener("click", () => dialog.close());
    open.addEventListener("click", () => dialog.showModal());
    dialog.append(title, text, close);
    wrapper.append(open, dialog);
    const footer = document.querySelector("footer");
    const privacy = footer?.querySelector(".eetp-enlace-privacidad");
    const footerEnd = footer?.querySelector(".footer-end");
    if (privacy && footerEnd) {
      const links = document.createElement("div");
      links.className = "eetp-footer-legal";
      footerEnd.after(links);
      links.append(privacy, wrapper);
    } else if (footer?.classList.contains("portal-footer")) {
      const copyright = footer.querySelector(":scope > span");
      const links = document.createElement("div");
      links.className = "eetp-footer-copyright";
      open.textContent = "Acerca de...";
      if (copyright) {
        copyright.before(links);
        links.appendChild(copyright);
        wrapper.classList.add("aviso-en-linea");
      } else {
        footer.prepend(links);
      }
      links.appendChild(wrapper);
    } else {
      const links = document.createElement("div");
      links.className = "eetp-footer-legal eetp-footer-legal-individual";
      links.appendChild(wrapper);
      const loginLegal = document.querySelector(".login-legal");
      if (loginLegal) loginLegal.appendChild(links);
      else if (footer) footer.appendChild(links);
      else document.body.appendChild(links);
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once:true });
  else init();
})();
