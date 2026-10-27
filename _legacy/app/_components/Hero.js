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
        <section className="containe flex flex-row h-auto max-lg:flex-col-reverse max-lg:h-auto">
            <div className="flex flex-col w-[50%] max-lg:w-full">
                <div className="h-auto">
                    <h1 className="h-auto mt-[30px] mb-[20px] flex items-center text-[#164E88] font-[700] max-lg:justify-center">Your E-Learning Partner</h1>
                    <p className="h-auto text-[65px] font-[900] w-auto leading-[normal] my-[50px] pr-[120px] max-lg:p-0 max-lg:text-center max-lg:text-[60px]">
                        You learn Better when We are Together
                    </p>
                    <p className="h-auto my-[30px] flex items-center text-[#999] w-[80%] max-lg:text-center max-lg:w-full">
                        Take high quality online Courses from the best instructors around the World & Develop your Skills.
                    </p>
                </div>
                <div className="h-[13%] flex flex-row max-lg:justify-center">
                    <Link style={{display:"flex"}} className="text-white bg-[#164E88] border-[1px] border-[#999] h-[50px] w-[130px] rounded-[15px] hover:bg-[#f9f9fb] hover:text-black justify-center items-center font-bold transition-all duration-300 max-md:w-[250px] max-md:h-[65px] max-md:text-[20px] mr-[40px] max-lg:mr-[20px] max-lg:text-center" href={"#"}>Get Started</Link>
                    <Link style={{display:"flex"}} className="text-white bg-[#164E88] border-[1px] border-[#999] h-[50px] w-[130px] rounded-[15px] hover:bg-[#f9f9fb] hover:text-black justify-center items-center font-bold transition-all duration-300 max-md:w-[250px] max-md:h-[65px] max-md:text-[20px] mr-[40px] max-lg:mr-0" href={"#"}>Discover</Link>
                </div>
            </div>
            <div className="flex w-[50%] max-lg:w-full">
                <Image
                    src="/hero1.png"
                    alt="Home Hero Section"
                    className='w-full h-full'
                    width={700}
                    height={700}
                />
            </div>
        </section>
    )
}
export default Hero;