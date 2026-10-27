'use client'

import Image from "next/image";
import Link from "next/link";
import { useEffect } from 'react'
const Popularcourse = () => {
    useEffect(()=>{
        const cardcon = document.getElementById('cardcon');
        const leftarr = document.getElementById("leftarr");
        const rightarr = document.getElementById("rightarr");
        rightarr.addEventListener('click', ()=>{
            const widthwindow = (window.innerWidth*0.85);
            cardcon.scrollBy({
                left: widthwindow,
                behavior: 'smooth'
            });
        })
        leftarr.addEventListener('click', ()=>{
            const widthwindow = (window.innerWidth*0.85);
            cardcon.scrollBy({
                left: -widthwindow,
                behavior: 'smooth'
            });
        })
    },[]);
    return (
        <section className="h-[700px] flex flex-col containe max-[450px]:h-[750px]">
            <div className="h-[15%] w-full flex flex-row justify-between items-center max-[450px]:flex-col max-[450px]:h-[25%]">
                <div>
                    <h1 className="text-[40px] font-[700] max-[450px]:text-center">Most Popular Courses</h1>
                </div>
                <div className="flex flex-row w-[120px] justify-between">
                    <div className="flex justify-center items-center bg-white h-[50px] w-[50px] rounded-[50%] shadow-md cursor-pointer hover:scale-125 transition-all ease-in" id="leftarr">
                        <Image
                            src="/arrow.png"
                            alt="Home"
                            className='w-[30px] h-[30px]'
                            width={700}
                            height={700}
                        />
                    </div>
                    <div className="flex justify-center items-center bg-white h-[50px] w-[50px] rounded-[50%] shadow-md cursor-pointer hover:scale-125 transition-all ease-in" id="rightarr">
                        <Image
                            src="/right-arrow.png"
                            alt="Home"
                            className='w-[30px] h-[30px]'
                            width={700}
                            height={700}
                        />
                    </div>
                </div>
            </div>
            <div className="h-[85%] w-full flex flex-row overflow-x-auto items-center max-[450px]:h-[75%]" id="cardcon">
                <div className="flex flex-col h-[85%] w-[25%] items-center bg-white rounded-[20px] flex-grow-0 flex-shrink-0 basis-auto mr-[35px] hover:scale-105 hover:transition-all hover:shadow-lg max-[1024px]:w-[30%] max-[768px]:w-[50%] max-[450px]:w-[90%] ml-[10px] max-[1440px]:w-[25%] max-[2560px]:w-[20%]">
                    <Image
                        src="/1stcourse.avif"
                        alt="Home Logo"
                        className='w-[95%] h-[250px] rounded-[20px] mt-[10px] object-cover'
                        width={700}
                        height={700}
                    />
                    <div className="flex flex-col w-full">
                        <div className="flex flex-col pl-[20px] h-[150px] justify-center">
                            <div className="h-[35px] w-[110px] text-[#164E88] bg-[#E5F0F1] text-[15px] font-[600] flex justify-center items-center rounded-[11px] max-[350px]:mt-[5px]">Web Design</div>
                            <Link href={"#"} className="text-[25px] font-[500] mt-[10px] text-[#4b4848] hover:text-[#164E88] max-[350px]:mt-0">The Complete Web Design Course</Link>
                        </div>
                        <div className="flex flex-row justify-around">
                            <div className="flex flex-col items-center">
                                <div className="flex justify-center items-center bg-[#E5F0F1] h-[40px] w-[40px] rounded-[50%] mr-[10px]">
                                    <Image
                                        src="/user.png"
                                        alt="Home Logo"
                                        className='w-[30px] h-[30px]'
                                        width={700}
                                        height={700}
                                    />
                                </div>
                                <p className="opacity-80">500k+</p>
                            </div>
                            <div className="flex flex-col items-center">
                                <div className="flex justify-center items-center bg-[#E5F0F1] h-[40px] w-[40px] rounded-[50%] mr-[10px]">
                                    <Image
                                        src="/star.png"
                                        alt="Home Logo"
                                        className='w-[30px] h-[30px]'
                                        width={700}
                                        height={700}
                                    />
                                </div>
                                <p className="opacity-80">4.9</p>
                            </div>
                            <div className="flex flex-col-reverse items-center">
                                <p className="opacity-80 mr-[7px]">$105.00</p>
                                <Image
                                    src="/instructor.jpg"
                                    alt="Home Logo"
                                    className='w-[40px] h-[40px] rounded-[50%]'
                                    width={700}
                                    height={700}
                                />
                            </div>
                        </div>
                    </div>
                </div>
                <div className="flex flex-col h-[85%] w-[25%] items-center bg-white rounded-[20px] flex-grow-0 flex-shrink-0 basis-auto mr-[35px] hover:scale-105 hover:transition-all hover:shadow-lg max-[1024px]:w-[30%] max-[768px]:w-[50%] max-[450px]:w-[90%] max-[1440px]:w-[25%] max-[2560px]:w-[20%]">
                    <Image
                        src="/2ndcourse.avif"
                        alt="Home Logo"
                        className='w-[95%] h-[250px] rounded-[20px] mt-[10px]'
                        width={700}
                        height={700}
                    />
                    <div className="flex flex-col w-full">
                        <div className="flex flex-col pl-[20px] h-[150px] justify-center">
                            <div className="h-[35px] w-[110px] text-[#164E88] bg-[#E5F0F1] text-[15px] font-[600] flex justify-center items-center rounded-[11px] max-[350px]:mt-[5px]">Web Design</div>
                            <Link href={"#"} className="text-[25px] font-[500] mt-[10px] text-[#4b4848] hover:text-[#164E88] max-[350px]:mt-0">The Complete Web Design Course</Link>
                        </div>
                        <div className="flex flex-row justify-around">
                            <div className="flex flex-col items-center">
                                <div className="flex justify-center items-center bg-[#E5F0F1] h-[40px] w-[40px] rounded-[50%] mr-[10px]">
                                    <Image
                                        src="/user.png"
                                        alt="Home Logo"
                                        className='w-[30px] h-[30px]'
                                        width={700}
                                        height={700}
                                    />
                                </div>
                                <p className="opacity-80">500k+</p>
                            </div>
                            <div className="flex flex-col items-center">
                                <div className="flex justify-center items-center bg-[#E5F0F1] h-[40px] w-[40px] rounded-[50%] mr-[10px]">
                                    <Image
                                        src="/star.png"
                                        alt="Home Logo"
                                        className='w-[30px] h-[30px]'
                                        width={700}
                                        height={700}
                                    />
                                </div>
                                <p className="opacity-80">4.9</p>
                            </div>
                            <div className="flex flex-col-reverse items-center">
                                <p className="opacity-80 mr-[7px]">$105.00</p>
                                <Image
                                    src="/instructor.jpg"
                                    alt="Home Logo"
                                    className='w-[40px] h-[40px] rounded-[50%]'
                                    width={700}
                                    height={700}
                                />
                            </div>
                        </div>
                    </div>
                </div>
                <div className="flex flex-col h-[85%] w-[25%] items-center bg-white rounded-[20px] flex-grow-0 flex-shrink-0 basis-auto mr-[35px] hover:scale-105 hover:transition-all hover:shadow-lg max-[1024px]:w-[30%] max-[768px]:w-[50%] max-[450px]:w-[90%] max-[1440px]:w-[25%] max-[2560px]:w-[20%]">
                    <Image
                        src="/3rdcourse.avif"
                        alt="Home Logo"
                        className='w-[95%] h-[250px] rounded-[20px] mt-[10px]'
                        width={700}
                        height={700}
                    />
                    <div className="flex flex-col w-full">
                        <div className="flex flex-col pl-[20px] h-[150px] justify-center">
                            <div className="h-[35px] w-[110px] text-[#164E88] bg-[#E5F0F1] text-[15px] font-[600] flex justify-center items-center rounded-[11px] max-[350px]:mt-[5px]">Web Design</div>
                            <Link href={"#"} className="text-[25px] font-[500] mt-[10px] text-[#4b4848] hover:text-[#164E88] max-[350px]:mt-0">The Complete Web Design Course</Link>
                        </div>
                        <div className="flex flex-row justify-around">
                            <div className="flex flex-col items-center">
                                <div className="flex justify-center items-center bg-[#E5F0F1] h-[40px] w-[40px] rounded-[50%] mr-[10px]">
                                    <Image
                                        src="/user.png"
                                        alt="Home Logo"
                                        className='w-[30px] h-[30px]'
                                        width={700}
                                        height={700}
                                    />
                                </div>
                                <p className="opacity-80">500k+</p>
                            </div>
                            <div className="flex flex-col items-center">
                                <div className="flex justify-center items-center bg-[#E5F0F1] h-[40px] w-[40px] rounded-[50%] mr-[10px]">
                                    <Image
                                        src="/star.png"
                                        alt="Home Logo"
                                        className='w-[30px] h-[30px]'
                                        width={700}
                                        height={700}
                                    />
                                </div>
                                <p className="opacity-80">4.9</p>
                            </div>
                            <div className="flex flex-col-reverse items-center">
                                <p className="opacity-80 mr-[7px]">$105.00</p>
                                <Image
                                    src="/instructor.jpg"
                                    alt="Home Logo"
                                    className='w-[40px] h-[40px] rounded-[50%]'
                                    width={700}
                                    height={700}
                                />
                            </div>
                        </div>
                    </div>
                </div>
                <div className="flex flex-col h-[85%] w-[25%] items-center bg-white rounded-[20px] flex-grow-0 flex-shrink-0 basis-auto mr-[35px] hover:scale-105 hover:transition-all hover:shadow-lg max-[1024px]:w-[30%] max-[768px]:w-[50%] max-[450px]:w-[90%] max-[1440px]:w-[25%] max-[2560px]:w-[20%]">
                    <Image
                        src="/4thcourse.jpeg"
                        alt="Home Logo"
                        className='w-[95%] h-[250px] rounded-[20px] mt-[10px]'
                        width={700}
                        height={700}
                    />
                    <div className="flex flex-col w-full">
                        <div className="flex flex-col pl-[20px] h-[150px] justify-center">
                            <div className="h-[35px] w-[110px] text-[#164E88] bg-[#E5F0F1] text-[15px] font-[600] flex justify-center items-center rounded-[11px] max-[350px]:mt-[5px]">Web Design</div>
                            <Link href={"#"} className="text-[25px] font-[500] mt-[10px] text-[#4b4848] hover:text-[#164E88] max-[350px]:mt-0">The Complete Web Design Course</Link>
                        </div>
                        <div className="flex flex-row justify-around">
                            <div className="flex flex-col items-center">
                                <div className="flex justify-center items-center bg-[#E5F0F1] h-[40px] w-[40px] rounded-[50%] mr-[10px]">
                                    <Image
                                        src="/user.png"
                                        alt="Home Logo"
                                        className='w-[30px] h-[30px]'
                                        width={700}
                                        height={700}
                                    />
                                </div>
                                <p className="opacity-80">500k+</p>
                            </div>
                            <div className="flex flex-col items-center">
                                <div className="flex justify-center items-center bg-[#E5F0F1] h-[40px] w-[40px] rounded-[50%] mr-[10px]">
                                    <Image
                                        src="/star.png"
                                        alt="Home Logo"
                                        className='w-[30px] h-[30px]'
                                        width={700}
                                        height={700}
                                    />
                                </div>
                                <p className="opacity-80">4.9</p>
                            </div>
                            <div className="flex flex-col-reverse items-center">
                                <p className="opacity-80 mr-[7px]">$105.00</p>
                                <Image
                                    src="/instructor.jpg"
                                    alt="Home Logo"
                                    className='w-[40px] h-[40px] rounded-[50%]'
                                    width={700}
                                    height={700}
                                />
                            </div>
                        </div>
                    </div>
                </div>
                <div className="flex flex-col h-[85%] w-[25%] items-center bg-white rounded-[20px] flex-grow-0 flex-shrink-0 basis-auto mr-[35px] hover:scale-105 hover:transition-all hover:shadow-lg max-[1024px]:w-[30%] max-[768px]:w-[50%] max-[450px]:w-[90%] max-[1440px]:w-[25%] max-[2560px]:w-[20%]">
                    <Image
                        src="/5thcourse.jpg"
                        alt="Home Logo"
                        className='w-[95%] h-[250px] rounded-[20px] mt-[10px] object-cover'
                        width={700}
                        height={700}
                    />
                    <div className="flex flex-col w-full">
                        <div className="flex flex-col pl-[20px] h-[150px] justify-center">
                            <div className="h-[35px] w-[110px] text-[#164E88] bg-[#E5F0F1] text-[15px] font-[600] flex justify-center items-center rounded-[11px] max-[350px]:mt-[5px]">Web Design</div>
                            <Link href={"#"} className="text-[25px] font-[500] mt-[10px] text-[#4b4848] hover:text-[#164E88] max-[350px]:mt-0">The Complete Web Design Course</Link>
                        </div>
                        <div className="flex flex-row justify-around">
                            <div className="flex flex-col items-center">
                                <div className="flex justify-center items-center bg-[#E5F0F1] h-[40px] w-[40px] rounded-[50%] mr-[10px]">
                                    <Image
                                        src="/user.png"
                                        alt="Home Logo"
                                        className='w-[30px] h-[30px]'
                                        width={700}
                                        height={700}
                                    />
                                </div>
                                <p className="opacity-80">500k+</p>
                            </div>
                            <div className="flex flex-col items-center">
                                <div className="flex justify-center items-center bg-[#E5F0F1] h-[40px] w-[40px] rounded-[50%] mr-[10px]">
                                    <Image
                                        src="/star.png"
                                        alt="Home Logo"
                                        className='w-[30px] h-[30px]'
                                        width={700}
                                        height={700}
                                    />
                                </div>
                                <p className="opacity-80">4.9</p>
                            </div>
                            <div className="flex flex-col-reverse items-center">
                                <p className="opacity-80 mr-[7px]">$105.00</p>
                                <Image
                                    src="/instructor.jpg"
                                    alt="Home Logo"
                                    className='w-[40px] h-[40px] rounded-[50%]'
                                    width={700}
                                    height={700}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    )
}
export default Popularcourse;