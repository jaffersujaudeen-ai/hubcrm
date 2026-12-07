import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
export default function Modal({open,onClose,title,children}) {
 return <AnimatePresence>{open && <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><motion.section className="modal glass" initial={{opacity:0,y:18,scale:.97}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:12,scale:.98}} transition={{duration:.2}}><header className="modal-head"><div><span className="eyebrow">WORKSPACE</span><h2>{title}</h2></div><button className="icon-btn" onClick={onClose}><X size={18}/></button></header>{children}</motion.section></div>}</AnimatePresence>
}