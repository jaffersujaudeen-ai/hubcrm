import { motion } from 'framer-motion'
import { ArrowUpRight, ArrowDownRight } from 'lucide-react'
export default function StatCard({label,value,change,icon:Icon,delay=0,negative=false}) {
 return <motion.article className="stat-card glass" initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{delay,duration:.45}} whileHover={{y:-4,transition:{duration:.18}}}><div className="stat-top"><span>{label}</span><div className="stat-icon"><Icon size={18}/></div></div><strong>{value}</strong><div className="stat-foot"><span className={negative?'trend down':'trend'}>{negative?<ArrowDownRight size={14}/>:<ArrowUpRight size={14}/>} {change}</span><span>vs last month</span></div></motion.article>
}