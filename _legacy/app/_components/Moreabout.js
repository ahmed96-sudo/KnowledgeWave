import Image from "next/image";
import Link from "next/link";
// h-auto text-[55px] font-[900] w-auto leading-[normal] my-[50px] pr-[120px] max-lg:p-0 max-lg:text-center max-md:text-[25px] max-lg:my-0
const Moreabout = () => {
    return (
        <section className="flex flex-row h-[600px] max-lg:flex-col-reverse max-lg:h-auto w-[85%] mx-auto my-[100px]">
            <div className="flex flex-col w-[50%] max-lg:w-full">
                <h1 className="h-auto text-[40px] font-[900] w-auto leading-[normal] mt-[40px] max-lg:text-center max-md:text-[25px]">Welcome to KnowledgeWave E-Learning Centre</h1>
                <p className="h-auto my-[20px] flex items-center text-[#999] w-[60%] max-lg:text-center max-lg:w-full">Here We guide to the Best Online Courses, E-Learning advice, and Technology and Resources for education and Training.</p>
                <div className="flex flex-col h-[40%] justify-around max-[768px]:flex-row max-[450px]:flex-col">
                    <div className="flex flex-row h-[40%] max-[450px]:mb-[20px]">
                        <Image
                            src="/secure.png"
                            alt="Home"
                            className='w-[30px] h-[30px] mt-[10px]'
                            width={700}
                            height={700}
                        />
                        <div className="flex flex-col ml-[20px] h-full">
                            <h4 className="font-[600] mb-[8px]">Safe & Secured</h4>
                            <p className="text-[#999] w-[70%] max-[450px]:w-full">Safe and Secured our Services and every Step of process.</p>
                        </div>
                    </div>
                    <div className="flex flex-row h-[40%]">
                        <Image
                            src="/instructor.png"
                            alt="Home"
                            className='w-[30px] h-[30px] mt-[10px]'
                            width={700}
                            height={700}
                        />
                        <div className="flex flex-col ml-[20px] h-full">
                            <h4 className="font-[600] mb-[8px]">Highly Expert Instructors</h4>
                            <p className="text-[#999] w-[70%] max-[450px]:w-full">There are Coffee Shops, Sports, Restaurants, and a multitude of great Study.</p>
                        </div>
                    </div>
                </div>
            </div>
            <div className="flex w-[50%] max-lg:w-full justify-center max-[768px]:h-[400px] max-[450px]:h-auto">
                <Image
                    src="/moreabout.jpg"
                    alt="Home"
                    className='w-[100%] h-full rounded-[20px] object-cover max-[768px]:w-[80%] max-[450px]:w-full'
                    width={700}
                    height={700}
                />
            </div>
        </section>
    )
}
export default Moreabout;