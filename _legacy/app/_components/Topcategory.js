import Image from "next/image";
import Link from "next/link";
// w-[20%] h-[85%] my-auto
const Topcategory = () => {
    return (
        <div>
            <hr className='mt-[20px]'/>
            <section className='flex flex-col h-[500px] w-[85%] my-[30px] mx-auto max-[1024px]:h-[800px]'>
                <div className="flex h-[30%] flex-col max-[1024px]:h-[20%] max-md:h-[30%]">
                    <h1 className='text-center text-[55px] font-[900] max-sm:text-[50px]'>Our Top Categories</h1>
                    <p className="h-auto my-[10px] flex items-center text-[#999] w-[34%] mx-auto text-center max-lg:text-center max-lg:w-full">Take High Quality Online Courses from the best Online Instructors around the world & Develop your Skills.</p>
                </div>
                <div className="h-[70%] flex flex-row justify-evenly mt-[20px] max-[1024px]:overflow-auto max-[1024px]:flex-wrap max-[1024px]:h-[80%] max-[1024px]:items-center max-md:flex-col max-md:h-[70%]">
                    <div className="h-[90%] w-[18%] bg-white rounded-[40px] flex flex-col items-center justify-evenly hover:scale-[1.11] transition-all ease-in hover:shadow-xl max-[1024px]:w-[40%] max-[1024px]:h-[40%] max-md:flex-row max-md:h-[15%] max-md:w-[90%]">
                        <Image
                            src="/vector.png"
                            alt="Home"
                            className='h-[90px] w-[90px] max-md:w-[40px] max-md:h-[40px]'
                            width={700}
                            height={700}
                        />
                        <div>
                            <h3 className="font-[900] text-[17px] text-center pb-[20px] max-md:p-0">Design</h3>
                            <Link style={{display:"flex"}} className="text-white bg-[#164E88] border-[1px] border-[#999] h-[40px] w-[120px] rounded-[15px] hover:bg-[#f9f9fb] hover:text-black justify-center items-center font-bold transition-all duration-300 max-md:w-[150px] max-md:h-[40px] max-md:text-[20px] max-lg:text-center max-lg:mx-auto" href="#">View More</Link>
                        </div>
                    </div>
                    <div className="h-[90%] w-[18%] bg-white rounded-[40px] flex flex-col items-center justify-evenly hover:scale-[1.11] transition-all ease-in hover:shadow-xl max-[1024px]:w-[40%] max-[1024px]:h-[40%] max-md:flex-row max-md:h-[15%] max-md:w-[90%]">
                        <Image
                            src="/web-programming.png"
                            alt="Home"
                            className='h-[90px] w-[90px] max-md:w-[40px] max-md:h-[40px]'
                            width={700}
                            height={700}
                        />
                        <div>
                            <h3 className="font-[900] text-[17px] text-center pb-[20px] max-md:p-0">Development</h3>
                            <Link style={{display:"flex"}} className="text-white bg-[#164E88] border-[1px] border-[#999] h-[40px] w-[120px] rounded-[15px] hover:bg-[#f9f9fb] hover:text-black justify-center items-center font-bold transition-all duration-300 max-md:w-[150px] max-md:h-[40px] max-md:text-[20px] max-lg:text-center max-lg:mx-auto" href="#">View More</Link>
                        </div>
                    </div>
                    <div className="h-[90%] w-[18%] bg-white rounded-[40px] flex flex-col items-center justify-evenly hover:scale-[1.11] transition-all ease-in hover:shadow-xl max-[1024px]:w-[40%] max-[1024px]:h-[40%] max-md:flex-row max-md:h-[15%] max-md:w-[90%]">
                        <Image
                            src="/bar-chart.png"
                            alt="Home"
                            className='h-[90px] w-[90px] max-md:w-[40px] max-md:h-[40px]'
                            width={700}
                            height={700}
                        />
                        <div>
                            <h3 className="font-[900] text-[17px] text-center pb-[20px] max-md:p-0">Business</h3>
                            <Link style={{display:"flex"}} className="text-white bg-[#164E88] border-[1px] border-[#999] h-[40px] w-[120px] rounded-[15px] hover:bg-[#f9f9fb] hover:text-black justify-center items-center font-bold transition-all duration-300 max-md:w-[150px] max-md:h-[40px] max-md:text-[20px] max-lg:text-center max-lg:mx-auto" href="#">View More</Link>
                        </div>
                    </div>
                    <div className="h-[90%] w-[18%] bg-white rounded-[40px] flex flex-col items-center justify-evenly hover:scale-[1.11] transition-all ease-in hover:shadow-xl max-[1024px]:w-[40%] max-[1024px]:h-[40%] max-md:flex-row max-md:h-[15%] max-md:w-[90%]">
                        <Image
                            src="/art.png"
                            alt="Home"
                            className='h-[90px] w-[90px] max-md:w-[40px] max-md:h-[40px]'
                            width={700}
                            height={700}
                        />
                        <div>
                            <h3 className="font-[900] text-[17px] text-center pb-[20px] max-md:p-0">Art & Culture</h3>
                            <Link style={{display:"flex"}} className="text-white bg-[#164E88] border-[1px] border-[#999] h-[40px] w-[120px] rounded-[15px] hover:bg-[#f9f9fb] hover:text-black justify-center items-center font-bold transition-all duration-300 max-md:w-[150px] max-md:h-[40px] max-md:text-[20px] max-lg:text-center max-lg:mx-auto" href="#">View More</Link>
                        </div>
                    </div>
                </div>
            </section>
            <hr/>
        </div>
    )
}
export default Topcategory;