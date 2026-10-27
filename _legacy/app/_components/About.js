import Image from "next/image";
import Link from "next/link";
const About = () => {
    return (
        <section className="containe flex flex-row h-auto max-lg:flex-col max-lg:h-auto">
            <div className="flex w-[50%] max-lg:w-full justify-center">
                <Image
                    src="/aboutphoto4.png"
                    alt="Home"
                    className='w-[80%] h-full'
                    width={700}
                    height={700}
                />
            </div>
            <div className="flex flex-col w-[50%] max-lg:w-full">
                <h3 className="h-auto text-[55px] font-[900] w-auto leading-[normal] my-[50px] pr-[120px] max-lg:p-0 max-lg:text-center max-md:text-[25px] max-lg:my-0">Welcome to KnowledgeWave E-Learning centre</h3>
                <p className="h-auto my-[30px] flex items-center text-[#999] w-[80%] max-lg:text-center max-lg:w-full">Here We guide to the Best Online Courses, E-Learning advice, and Technology and Resources for education and Training.</p>
                <Link style={{display:"flex"}} className="text-white bg-[#164E88] border-[1px] border-[#999] h-[50px] w-[130px] rounded-[15px] hover:bg-[#f9f9fb] hover:text-black justify-center items-center font-bold transition-all duration-300 max-md:w-[250px] max-md:h-[65px] max-md:text-[20px] max-lg:text-center max-lg:mx-auto" href="#">Know More</Link>
            </div>
        </section>
    )
}
export default About;