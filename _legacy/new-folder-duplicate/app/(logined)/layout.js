// import './globals.css'
// import { Inter } from 'next/font/google'
// import Header from './_components/Header'
// import Foot from './_components/Foot'

// const inter = Inter({ subsets: ['latin'] })

export const metadata = {
    title: 'Dashboard',
    description: 'Dynamic E-learning Dashboard.',
}

export default function loginedLayout({ children }) {
    return (
        <html lang="en">
        <body>
            {/* <Header /> */}
            {children}
            {/* <Foot /> */}
        </body>
        </html>
    )
}
