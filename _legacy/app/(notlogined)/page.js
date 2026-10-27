import Image from 'next/image'
import Hero from '../_components/Hero'
import Partener from "../_components/Partener"
import About from "../_components/About"
import Topcategory from "../_components/Topcategory"
import Popularcourse from "../_components/Popularcourse"
import Moreabout from "../_components/Moreabout"
import Trustclient from "../_components/Trustclient"

export default function Home() {
  return (
    <main>
      <hr/>
      <Hero />
      <hr className='mt-[20px]'/>
      <Partener />
      <hr/>
      <About />
      <Topcategory />
      <Popularcourse />
      <Moreabout />
      <Trustclient />
    </main>
  )
}