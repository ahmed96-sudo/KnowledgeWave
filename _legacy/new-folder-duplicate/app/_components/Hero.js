import Image from 'next/image'
import Link from 'next/link'
import "../globals.css"
{/* <Image
                src="/opening.jpg"
                alt="Home Logo"
                className='w-full pr-[19%]'
                width={700}
                height={700}
            /> */}
const Hero = () => {
    return (
        <section className='containe flex flex-row h-[600px]'>
            <div className='flex flex-col w-[50%]'>
                <div className='h-[80%]'>
                    <h1 className='h-[15%] flex items-center text-[#164E88] font-[700]'>Your E-Learning Partner</h1>
                    <p className='h-auto text-[65px] font-[900] w-[80%] leading-[normal]'>
                        You learn Better when We are Together
                    </p>
                    <p className='h-[30%] flex items-center text-[#999] w-[80%]'>
                        Take high quality online Courses from the best instructors around the World & Develop your Skills.
                    </p>
                </div>
                <div className='h-[13%] flex flex-row'>
                    <Link style={{display:"flex"}} className="text-white bg-[#164E88] border-[1px] border-[#999] h-[50px] w-[130px] rounded-[15px] hover:bg-[#f9f9fb] hover:text-black justify-center items-center font-bold transition-all duration-300 max-md:w-[250px] max-md:h-[65px] max-md:text-[25px] mr-[40px]" href="/signup">Get Started</Link>
                    <Link style={{display:"flex"}} className="text-black bg-[#f9f9fb] border-[1px] border-[#999] h-[50px] w-[130px] rounded-[15px] hover:bg-[#164E88] hover:text-white justify-center items-center font-bold transition-all duration-300 max-md:w-[250px] max-md:h-[65px] max-md:text-[25px]" href="/courses">Discover</Link>
                </div>
            </div>
            <div className='flex w-[50%]'>
                <Image
                    src="/hero.png"
                    alt="Home Logo"
                    className='w-full h-full'
                    width={700}
                    height={700}
                />
            </div>
        </section>
    )
}
export default Hero;