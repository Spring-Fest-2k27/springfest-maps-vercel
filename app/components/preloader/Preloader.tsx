import AssetLoader from "./AssetLoader";
import "./preloader.css";

/** Shortest time the bar takes to crawl to 90%, and the longest it waits there for a slow connection. */
const CRAWL = 1100;
const LIMIT = 5000;

/* Plain script, so it runs before anything is painted and needs nothing else to have loaded. It only sets an
   attribute on <html>; without it (or on later loads in the same tab) the preloader never shows. */
const BOOT = `(function(){
  var root=document.documentElement;
  try{ if(sessionStorage.getItem("sf-seen")) return; sessionStorage.setItem("sf-seen","1"); }catch(e){ return; }
  root.dataset.boot="loading";
  var done=false, wait=function(ms){ return new Promise(function(r){ setTimeout(r,ms); }); };
  var ready=new Promise(function(r){ addEventListener("sf-ready",r,{once:true}); });
  var finish=function(){ if(done) return; done=true; root.dataset.boot="done"; setTimeout(function(){ delete root.dataset.boot; },480); };
  var painted=new Promise(function(r){ requestAnimationFrame(function(){ requestAnimationFrame(r); }); });
  Promise.all([painted.then(function(){ return wait(${CRAWL}); }),ready]).then(finish); wait(${LIMIT}).then(finish);
})();`;

/** Covers the first page of a visit, until AssetLoader says that page is ready: the festival logo over a gold loading bar. */
export default function Preloader() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      <div className="preloader" role="status" aria-label="Loading Spring Fest">
        <img className="preloader-logo" src="/preloader/wordmark.webp" width={720} height={265} alt="" fetchPriority="high" />
        <div className="preloader-bar"><i /></div>
      </div>
      <AssetLoader />
    </>
  );
}
