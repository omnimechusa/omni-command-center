/* Existing official artwork only. No filters, redraw, re-export or generated glow. */
'use strict';
(()=>{
 const source=new URL('../icons/brand/logo33.png',document.currentScript.src).href;
 function image(className='cc-brand-mark'){const img=document.createElement('img');img.className=className;img.src=source;img.alt='Omni Mechanical';img.width=604;img.height=567;img.decoding='async';return img;}
 function plain(root=document){
  for(const node of root.querySelectorAll('img.cc-brand-mark,img.cc-brand-lockup,img.cc-splash,img[alt="Omni Mechanical" i],img[alt="Omni logo" i],.brand img,img[src*="omni-mechanical-logo" i],[data-omni-logo]')){
   const img=node.tagName==='IMG'?node:image(node.className?.baseVal||node.className||'cc-brand-mark');
   if(img!==node)node.replaceWith(img);if(img.src!==source)img.src=source;img.alt='Omni Mechanical';img.width=604;img.height=567;
   for(const key of ['filter','backdrop-filter','text-shadow','box-shadow','animation','background-image'])img.style.removeProperty(key);
   img.removeAttribute('filter');img.style.filter='none';img.style.boxShadow='none';img.style.textShadow='none';img.style.animation='none';img.style.height='auto';img.style.objectFit='contain';
  }
 }
 window.CCBrand33={source,image,plain};
})();
