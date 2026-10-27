'use client'

import Image from "next/image";
import Link from "next/link";
import { useEffect } from 'react'
const Trustclient = () => {
    useEffect(()=>{
        const clientcard = document.querySelectorAll(".clientcard");
        const leftarrclient = document.getElementById("leftarrclient");
        const rightarrclient = document.getElementById("rightarrclient");
        let counter = 0;
        rightarrclient.addEventListener('click', ()=>{
            if (counter > 3) counter = 3;
            let card = clientcard[counter];
            let nxtcard = clientcard[counter+1];
            card.style.transform = "translateX(-" + (100 * (counter + 1)) + "%)";
            nxtcard.style.transform = "translateX(-" + (100 * (counter + 1)) + "%)";
            counter++;
            if (counter == 3) {
                rightarrclient.style.visibility = "hidden";
            } else {
                leftarrclient.style.visibility = "visible";
            }
        })
        leftarrclient.addEventListener('click', ()=>{
            if (counter < 0) counter = 0;
            let presentcard = clientcard[counter];
            let lastcard = clientcard[counter-1];
            presentcard.style.transform = "translateX(" + (100 * (counter - 1)) + "%)";
            lastcard.style.transform = "translateX(-" + (100 * (counter - 1)) + "%)";
            counter--;
            if (counter == 0) {
                leftarrclient.style.visibility = "hidden";
            } else {
                rightarrclient.style.visibility = "visible";
            }
        })
    },[]);
    return (
        <section className="flex flex-col h-[500px] w-[85%] my-[30px] mx-auto max-[1024px]:h-[800px]">
            <div className="flex h-[30%] flex-col max-[1024px]:h-[20%] max-md:h-[30%]">
                <h1 className="text-center text-[55px] font-[900] max-sm:text-[40px]">Our Trusted Clients</h1>
                <p className="h-auto my-[10px] flex items-center text-[#999] w-[34%] mx-auto text-center max-lg:text-center max-lg:w-full">Take High Quality Online Courses from the best online instructors around the World & Develop your Skills.</p>
            </div>
            <div className="h-[60%] flex flex-row justify-center items-center mt-[20px] max-[1024px]:h-[80%] max-[1024px]:items-center max-md:flex-row max-md:h-[70%] max-[1024px]:mt-0">
                <div className="flex justify-center items-center bg-white h-[50px] w-[50px] rounded-[50%] shadow-md cursor-pointer hover:scale-125 transition-all ease-in mr-[15px] invisible" id="leftarrclient">
                    <Image
                        src="/arrow.png"
                        alt="Home"
                        className='w-[30px] h-[30px]'
                        width={700}
                        height={700}
                    />
                </div>
                <div id="clientcards" className="flex flex-row w-[60%] h-full flex-nowrap overflow-hidden max-[1024px]:h-[90%] max-[1024px]:w-[80%] max-md:w-full max-md:h-full">
                    <div className="w-full bg-white border-[1px] border-solid border-[#999] rounded-[10px] flex flex-row justify-between h-full flex-shrink-0 flex-grow-0 basis-auto clientcard max-[1024px]:flex-col-reverse transition-all ease-in duration-300">
                        <div className="h-auto w-[70%] flex flex-col justify-center pl-[50px] max-[1024px]:w-auto max-[1024px]:text-center max-[1024px]:py-[10px] max-[1024px]:px-[20px]">
                            <p className="text-[20px] font-[300] font-sans mb-[15px] italic max-[350px]:text-[16px]">&apos;&apos;Aenean Valputate massa consequat sapien imperdiet rhoncus. Ut at auctor purus, ac varius dolor. In aliquet erat eu est auctor porttitor.&apos;&apos;</p>
                            <div className="flex flex-col h-auto">
                                <h5 className="text-[25px] font-[700] max-md:text-[17px]">Larry Diamond</h5>
                                <p className="text-[20px] font-[500] max-md:text-[14px]">Student, Alex University</p>
                            </div>
                        </div>
                        <div className="flex items-center justify-center w-[30%] max-[1024px]:w-full max-[1024px]:h-full max-[1024px]:mt-auto max-md:m-auto">
                            <Image
                                src="/1stclient.png"
                                alt="Home "
                                className='w-[70%] h-[70%] rounded-[50%] object-cover max-[1024px]:h-[90%] max-[1024px]:w-[50%] max-[450px]:w-[90%] max-[450px]:h-[80%] max-[768px]:w-[70%] max-[768px]:h-[90%]'
                                width={700}
                                height={700}
                            />
                        </div>
                    </div>
                    <div className="w-full bg-white border-[1px] border-solid border-[#999] rounded-[10px] flex flex-row justify-between h-full flex-shrink-0 flex-grow-0 basis-auto clientcard max-[1024px]:flex-col-reverse transition-all ease-in duration-300">
                        <div className="h-auto w-[70%] flex flex-col justify-center pl-[50px] max-[1024px]:w-auto max-[1024px]:text-center max-[1024px]:py-[10px] max-[1024px]:px-[20px]">
                            <p className="text-[20px] font-[300] font-sans mb-[15px] italic max-[350px]:text-[16px]">&apos;&apos;Aenean Valputate massa consequat sapien imperdiet rhoncus. Ut at auctor purus, ac varius dolor. In aliquet erat eu est auctor porttitor.&apos;&apos;</p>
                            <div className="flex flex-col h-auto">
                                <h5 className="text-[25px] font-[700] max-md:text-[17px]">Larry Diamond</h5>
                                <p className="text-[20px] font-[500] max-md:text-[14px]">Chief Executive Officer, Linseas</p>
                            </div>
                        </div>
                        <div className="flex items-center justify-center w-[30%] max-[1024px]:w-full max-[1024px]:h-full max-[1024px]:mt-auto max-md:m-auto">
                            <Image
                                src="/2ndclient.png"
                                alt="Home "
                                className='w-[70%] h-[70%] rounded-[50%] object-cover max-[1024px]:h-[90%] max-[1024px]:w-[50%] max-[450px]:w-[90%] max-[450px]:h-[80%] max-[768px]:w-[70%] max-[768px]:h-[90%]'
                                width={700}
                                height={700}
                            />
                        </div>
                    </div>
                    <div className="w-full bg-white border-[1px] border-solid border-[#999] rounded-[10px] flex flex-row justify-between h-full flex-shrink-0 flex-grow-0 basis-auto clientcard max-[1024px]:flex-col-reverse transition-all ease-in duration-300">
                        <div className="h-auto w-[70%] flex flex-col justify-center pl-[50px] max-[1024px]:w-auto max-[1024px]:text-center max-[1024px]:py-[10px] max-[1024px]:px-[20px]">
                            <p className="text-[20px] font-[300] font-sans mb-[15px] italic max-[350px]:text-[16px]">&apos;&apos;Aenean Valputate massa consequat sapien imperdiet rhoncus. Ut at auctor purus, ac varius dolor. In aliquet erat eu est auctor porttitor.&apos;&apos;</p>
                            <div className="flex flex-col h-auto">
                                <h5 className="text-[25px] font-[700] max-md:text-[17px]">Larry Diamond</h5>
                                <p className="text-[20px] font-[500] max-md:text-[14px]">Chief Executive Officer, Linseas</p>
                            </div>
                        </div>
                        <div className="flex items-center justify-center w-[30%] max-[1024px]:w-full max-[1024px]:h-full max-[1024px]:mt-auto max-md:m-auto">
                            <Image
                                src="/3rdclient.png"
                                alt="Home Logo"
                                className='w-[70%] h-[70%] rounded-[50%] object-cover max-[1024px]:h-[90%] max-[1024px]:w-[50%] max-[450px]:w-[90%] max-[450px]:h-[80%] max-[768px]:w-[70%] max-[768px]:h-[90%]'
                                width={700}
                                height={700}
                            />
                        </div>
                    </div>
                    <div className="w-full bg-white border-[1px] border-solid border-[#999] rounded-[10px] flex flex-row justify-between h-full flex-shrink-0 flex-grow-0 basis-auto clientcard max-[1024px]:flex-col-reverse transition-all ease-in duration-300">
                        <div className="h-auto w-[70%] flex flex-col justify-center pl-[50px] max-[1024px]:w-auto max-[1024px]:text-center max-[1024px]:py-[10px] max-[1024px]:px-[20px]">
                            <p className="text-[20px] font-[300] font-sans mb-[15px] italic max-[350px]:text-[16px]">&apos;&apos;Aenean Valputate massa consequat sapien imperdiet rhoncus. Ut at auctor purus, ac varius dolor. In aliquet erat eu est auctor porttitor.&apos;&apos;</p>
                            <div className="flex flex-col h-auto">
                                <h5 className="text-[25px] font-[700] max-md:text-[17px]">Larry Diamond</h5>
                                <p className="text-[20px] font-[500] max-md:text-[14px]">Chief Executive Officer, Linseas</p>
                            </div>
                        </div>
                        <div className="flex items-center justify-center w-[30%] max-[1024px]:w-full max-[1024px]:h-full max-[1024px]:mt-auto max-md:m-auto">
                            <Image
                                src="/4thclient.png"
                                alt="Home"
                                className='w-[70%] h-[70%] rounded-[50%] object-cover max-[1024px]:h-[90%] max-[1024px]:w-[50%] max-[450px]:w-[90%] max-[450px]:h-[80%] max-[768px]:w-[70%] max-[768px]:h-[90%]'
                                width={700}
                                height={700}
                            />
                        </div>
                    </div>
                </div>
                <div className="flex justify-center items-center bg-white h-[50px] w-[50px] rounded-[50%] shadow-md cursor-pointer hover:scale-125 transition-all ease-in ml-[15px]" id="rightarrclient">
                    <Image
                        src="/right-arrow.png"
                        alt="Home"
                        className='w-[30px] h-[30px]'
                        width={700}
                        height={700}
                    />
                </div>
            </div>
        </section>
    )
}
export default Trustclient;