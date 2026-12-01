(function () {
  'use strict';

  function injectLayoutStyles() {
    if (document.getElementById('garbalia-tables-layout-style')) return;

    const style = document.createElement('style');
    style.id = 'garbalia-tables-layout-style';
    style.textContent = `
      html body.app-shell main.wrap:has(.tables-grid){
        width:min(1480px,100%)!important;
        min-height:0!important;
        height:auto!important;
        display:flex!important;
        flex-direction:column!important;
        justify-content:flex-start!important;
        align-items:stretch!important;
        gap:10px!important;
        padding-top:18px!important;
        padding-bottom:28px!important;
        overflow:visible!important;
      }
      html body.app-shell main.wrap:has(.tables-grid)>.page-head{
        width:min(1380px,100%)!important;
        margin:0 auto 2px!important;
        flex:0 0 auto!important;
      }
      .garbalia-takeaway-section{
        width:min(1040px,calc(100% - 24px));
        height:auto!important;
        min-height:0!important;
        flex:0 0 auto!important;
        align-self:center!important;
        margin:0 auto 2px!important;
        padding:8px 9px 9px;
        border:1px solid rgba(150,88,24,.24);
        border-radius:17px;
        background:
          radial-gradient(circle at 88% -55%,rgba(255,255,255,.82),transparent 50%),
          linear-gradient(145deg,#fff5e2,#efd4a7);
        box-shadow:0 9px 22px rgba(91,52,18,.09),inset 0 1px 0 rgba(255,255,255,.94);
      }
      .garbalia-takeaway-head{
        display:flex;
        align-items:center;
        justify-content:space-between;
        gap:10px;
        margin:0 2px 7px;
      }
      .garbalia-takeaway-head strong{
        display:block;
        color:#4b2d16;
        font-size:.82rem;
        font-weight:950;
        letter-spacing:-.01em;
      }
      .garbalia-takeaway-head>span{
        display:inline-flex;
        align-items:center;
        min-height:23px;
        padding:3px 8px;
        border-radius:999px;
        background:rgba(127,72,19,.11);
        color:#86521e;
        font-size:.64rem;
        font-weight:900;
        white-space:nowrap;
      }
      .garbalia-takeaway-grid{
        display:grid;
        grid-template-columns:repeat(5,minmax(0,1fr));
        gap:8px;
        width:100%;
      }
      body.app-shell .garbalia-takeaway-grid .table-card,
      body.app-shell .garbalia-takeaway-grid .table-card.free{
        min-height:66px!important;
        height:auto!important;
        padding:8px 9px!important;
        border-width:1px!important;
        border-radius:14px!important;
        border-color:#c98635!important;
        background:
          radial-gradient(circle at 91% -28%,rgba(255,255,255,.88),transparent 46%),
          linear-gradient(145deg,#fff1cf,#e9bd6d)!important;
        box-shadow:0 7px 16px rgba(122,70,18,.12),inset 0 1px 0 rgba(255,255,255,.96)!important;
      }
      body.app-shell .garbalia-takeaway-grid .table-card:hover{
        transform:translateY(-2px)!important;
        box-shadow:0 11px 22px rgba(122,70,18,.16),inset 0 1px 0 rgba(255,255,255,.96)!important;
      }
      body.app-shell .garbalia-takeaway-grid .table-card.occupied{
        border-color:#b5473d!important;
        background:linear-gradient(145deg,#fff0e5,#f3b29e)!important;
      }
      body.app-shell .garbalia-takeaway-grid .table-card.pending{
        border-color:#d28c20!important;
        background:linear-gradient(145deg,#fff5d6,#efc268)!important;
      }
      body.app-shell .garbalia-takeaway-grid .table-card span{
        font-size:.92rem!important;
        line-height:1.05!important;
        white-space:nowrap!important;
      }
      body.app-shell .garbalia-takeaway-grid .table-card strong{
        margin-top:5px!important;
        padding:4px 7px!important;
        font-size:.67rem!important;
      }
      body.app-shell .garbalia-takeaway-grid .table-card span:before{
        content:"↗";
        display:inline-grid;
        place-items:center;
        width:21px;
        height:21px;
        margin-right:5px;
        border-radius:7px;
        background:rgba(86,47,13,.12);
        color:#6c3d14;
        font-size:.70rem;
        vertical-align:middle;
      }
      /* Keep 16 dining seats in two equal rows on desktop and laptops.
         Fluid viewport units scale the cards without zoom or horizontal scroll. */
      html body.app-shell main.wrap:has(.tables-grid)>.tables-grid{
        width:100%!important;
        max-width:none!important;
        margin:0 auto!important;
        flex:0 0 auto!important;
        align-self:center!important;
        display:grid!important;
        grid-template-columns:repeat(8,minmax(0,1fr))!important;
        gap:clamp(6px,.85vw,16px)!important;
        padding-block:clamp(5px,1.2vh,14px)!important;
        align-items:stretch!important;
      }
      html body.app-shell main.wrap:has(.tables-grid)>.tables-grid>.table-card{
        min-width:0!important;
        min-height:clamp(76px,min(8.2vw,15vh),156px)!important;
        height:auto!important;
        padding:clamp(6px,.8vw,15px)!important;
        border-radius:clamp(13px,1.65vw,26px)!important;
        align-items:center!important;
        justify-content:center!important;
        text-align:center!important;
      }
      html body.app-shell main.wrap:has(.tables-grid)>.tables-grid>.table-card span{
        width:100%!important;
        font-size:clamp(.72rem,1.23vw,1.42rem)!important;
        line-height:1.16!important;
        white-space:normal!important;
        overflow-wrap:anywhere!important;
        text-align:center!important;
      }
      html body.app-shell main.wrap:has(.tables-grid)>.tables-grid>.table-card strong{
        min-width:0!important;
        max-width:100%!important;
        margin-top:clamp(4px,.65vw,11px)!important;
        padding:clamp(3px,.3vw,6px) clamp(4px,.55vw,10px)!important;
        font-size:clamp(.62rem,.86vw,.94rem)!important;
        line-height:1.2!important;
        white-space:normal!important;
        overflow-wrap:anywhere!important;
        text-align:center!important;
        justify-content:center!important;
      }
      @media (min-width:981px){
        html body.app-shell main.wrap:has(.tables-grid){
          width:100%!important;
          max-width:none!important;
          padding-inline:clamp(12px,4vw,85px)!important;
          gap:clamp(8px,1.3vh,20px)!important;
        }
        html body.app-shell main.wrap:has(.tables-grid)>.page-head{width:100%!important}
        .garbalia-takeaway-section{width:min(100%,1040px)!important}
      }
      @media (min-width:701px) and (max-width:980px){
        html body.app-shell main.wrap:has(.tables-grid)>.tables-grid{grid-template-columns:repeat(4,minmax(0,1fr))!important}
        html body.app-shell main.wrap:has(.tables-grid)>.tables-grid>.table-card span{font-size:clamp(.9rem,1.8vw,1.2rem)!important}
        html body.app-shell main.wrap:has(.tables-grid)>.tables-grid>.table-card strong{font-size:.76rem!important}
      }
      @media (max-width:700px){
        html body.app-shell main.wrap:has(.tables-grid)>.tables-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px!important}
        html body.app-shell main.wrap:has(.tables-grid)>.tables-grid>.table-card{min-height:88px!important}
        html body.app-shell main.wrap:has(.tables-grid)>.tables-grid>.table-card span{font-size:clamp(.92rem,3.2vw,1.16rem)!important}
        html body.app-shell main.wrap:has(.tables-grid)>.tables-grid>.table-card strong{font-size:.75rem!important}
      }
      @media (max-width:980px) {
        .garbalia-takeaway-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
      }
      @media (max-width:640px) {
        html body.app-shell main.wrap:has(.tables-grid){gap:8px!important;padding-top:12px!important}
        .garbalia-takeaway-section{width:calc(100% - 16px);padding:8px;border-radius:15px;margin:0 auto!important}
        .garbalia-takeaway-grid{grid-template-columns:1fr 1fr;gap:7px}
        body.app-shell .garbalia-takeaway-grid .table-card{min-height:62px!important;padding:8px!important}
      }
      @media (max-width:360px) {
        .garbalia-takeaway-grid{grid-template-columns:1fr}
      }

      /* Fit the entire table board, not just the dining cards, to the usable
         browser viewport. Header/footer use their actual flex sizes. No
         overflow:hidden: alerts and exceptionally short windows stay reachable. */
      @media(min-width:981px){
        html body.app-shell:has(>main.wrap>.tables-grid){
          height:100vh!important;
          height:100dvh!important;
          min-height:100vh!important;
          min-height:100dvh!important;
          display:flex!important;
          flex-direction:column!important;
        }
        html body.app-shell:has(>main.wrap>.tables-grid)>.topbar{
          flex:0 0 auto!important;
          min-height:clamp(48px,8vh,72px)!important;
          padding-block:clamp(4px,.8vh,10px)!important;
        }
        html body.app-shell:has(>main.wrap>.tables-grid)>main.wrap{
          flex:1 1 0!important;
          min-height:300px!important;
          height:auto!important;
          padding:clamp(5px,1.3vh,16px) clamp(12px,4vw,85px)!important;
          gap:clamp(5px,1.2vh,14px)!important;
          justify-content:flex-start!important;
        }
        html body.app-shell:has(>main.wrap>.tables-grid)>main.wrap>.page-head{
          flex:0 0 auto!important;
          margin:0!important;
          padding:0!important;
          min-height:0!important;
        }
        html body.app-shell:has(>main.wrap>.tables-grid)>main.wrap>.page-head h1{
          font-size:clamp(1.3rem,3.7vh,2.1rem)!important;
          line-height:1.1!important;
        }
        html body.app-shell:has(>main.wrap>.tables-grid)>main.wrap>.page-head .live-date-pill{
          min-height:clamp(28px,4.9vh,42px)!important;
          padding:clamp(4px,.65vh,9px) 12px!important;
        }
        html body.app-shell:has(>main.wrap>.tables-grid)>main.wrap>.warn,
        html body.app-shell:has(>main.wrap>.tables-grid)>main.wrap>.flash{
          flex:0 0 auto!important;
          margin:0!important;
        }
        html body.app-shell:has(>main.wrap>.tables-grid)>main.wrap>.garbalia-takeaway-section{
          width:min(100%,1040px)!important;
          flex:.9 1 0!important;
          min-height:0!important;
          display:flex!important;
          flex-direction:column!important;
          gap:clamp(3px,.7vh,8px)!important;
          padding:clamp(5px,.9vh,10px)!important;
          margin:0 auto!important;
        }
        html body.app-shell:has(>main.wrap>.tables-grid) .garbalia-takeaway-head{
          flex:0 0 auto!important;
          margin:0!important;
        }
        html body.app-shell:has(>main.wrap>.tables-grid) .garbalia-takeaway-head>span{
          min-height:18px!important;
          padding:2px 6px!important;
        }
        html body.app-shell:has(>main.wrap>.tables-grid) .garbalia-takeaway-grid{
          flex:1 1 0!important;
          min-height:0!important;
          grid-template-columns:repeat(5,minmax(0,1fr))!important;
          grid-auto-rows:minmax(48px,1fr)!important;
          gap:clamp(4px,.8vh,9px)!important;
        }
        html body.app-shell:has(>main.wrap>.tables-grid)>main.wrap>.tables-grid{
          flex:1.1 1 0!important;
          min-height:0!important;
          grid-template-columns:repeat(8,minmax(0,1fr))!important;
          grid-auto-rows:minmax(56px,1fr)!important;
          padding:0!important;
          margin:0!important;
          gap:clamp(5px,min(.85vw,1.3vh),14px)!important;
        }
        html body.app-shell:has(>main.wrap>.tables-grid)>main.wrap>.tables-grid>.table-card,
        html body.app-shell:has(>main.wrap>.tables-grid) .garbalia-takeaway-grid>.table-card{
          min-height:0!important;
          height:auto!important;
          min-width:0!important;
          padding:clamp(3px,.85vh,12px) clamp(4px,.65vw,12px)!important;
          border-radius:clamp(10px,2.8vh,25px)!important;
          display:flex!important;
          justify-content:center!important;
          align-items:center!important;
          text-align:center!important;
          gap:clamp(2px,.65vh,8px)!important;
        }
        html body.app-shell:has(>main.wrap>.tables-grid)>main.wrap>.tables-grid>.table-card span,
        html body.app-shell:has(>main.wrap>.tables-grid) .garbalia-takeaway-grid>.table-card span{
          font-size:clamp(.72rem,min(1.25vw,2.35vh),1.42rem)!important;
          white-space:normal!important;
          overflow-wrap:anywhere!important;
          line-height:1.12!important;
          text-align:center!important;
        }
        html body.app-shell:has(>main.wrap>.tables-grid)>main.wrap>.tables-grid>.table-card strong,
        html body.app-shell:has(>main.wrap>.tables-grid) .garbalia-takeaway-grid>.table-card strong{
          margin:0!important;
          min-width:0!important;
          max-width:100%!important;
          padding:clamp(2px,.45vh,6px) clamp(4px,.55vw,10px)!important;
          font-size:clamp(.61rem,min(.89vw,1.72vh),.94rem)!important;
          line-height:1.1!important;
          white-space:normal!important;
          overflow-wrap:anywhere!important;
        }
        html body.app-shell:has(>main.wrap>.tables-grid) .garbalia-takeaway-grid>.table-card span:before{
          width:clamp(12px,2.25vh,21px)!important;
          height:clamp(12px,2.25vh,21px)!important;
          margin-right:4px!important;
        }
        html body.app-shell:has(>main.wrap>.tables-grid)>.app-footer{
          flex:0 0 auto!important;
          margin-top:0!important;
          padding:0 clamp(12px,4vw,85px) clamp(3px,.8vh,10px)!important;
        }
        html body.app-shell:has(>main.wrap>.tables-grid)>.app-footer .footer-inner{
          width:100%!important;
          padding:clamp(4px,1vh,12px) 0!important;
          gap:10px!important;
        }
        html body.app-shell:has(>main.wrap>.tables-grid)>.app-footer .footer-mark{
          width:clamp(34px,7vh,76px)!important;
          height:clamp(24px,4.5vh,44px)!important;
          flex:0 0 clamp(34px,7vh,76px)!important;
        }
        html body.app-shell:has(>main.wrap>.tables-grid)>.app-footer .footer-credit{
          font-size:clamp(.68rem,1.5vh,.9rem)!important;
        }
        html body.app-shell:has(>main.wrap>.tables-grid)>.app-footer .whatsapp-link{
          min-height:26px!important;
          padding:4px 11px!important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function organizeTakeawayCards() {
    const grid = document.querySelector('.tables-grid');
    if (!grid) return;

    const takeawayCards = Array.from(grid.querySelectorAll('.table-card')).filter(function (card) {
      const name = card.querySelector('span');
      return name && /^გატანა\s*\d+$/i.test(name.textContent.trim());
    });

    if (!takeawayCards.length) return;

    let section = document.querySelector('.garbalia-takeaway-section');
    if (!section) {
      section = document.createElement('section');
      section.className = 'garbalia-takeaway-section';
      section.innerHTML = '<div class="garbalia-takeaway-head"><strong>გატანის შეკვეთები</strong><span data-takeaway-count></span></div><div class="garbalia-takeaway-grid"></div>';
      grid.parentNode.insertBefore(section, grid);
    }

    const takeawayGrid = section.querySelector('.garbalia-takeaway-grid');
    takeawayCards.forEach(function (card) {
      card.classList.add('takeaway-card');
      takeawayGrid.appendChild(card);
    });
    const count = section.querySelector('[data-takeaway-count]');
    if (count) count.textContent = takeawayGrid.children.length + ' გატანა';
  }

  function start() {
    injectLayoutStyles();
    organizeTakeawayCards();
    window.setTimeout(organizeTakeawayCards, 250);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
