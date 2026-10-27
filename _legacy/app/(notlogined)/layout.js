import '../globals.css'
import { Inter } from 'next/font/google'
import Header from '../_components/Header'
import Foot from '../_components/Foot'

const inter = Inter({ subsets: ['latin'] })

export const metadata = {
  title: 'KnowledgeWave',
  description: 'Dynamic E-learning Platform designed to Empower Learners with a Diverse range of Online Courses and Resources, Fostering Continuous Growth and Skill Development.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Header />
        {children}
        <Foot />
      </body>
    </html>
  )
}
