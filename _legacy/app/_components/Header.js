'use client'

import Image from 'next/image'
import { useEffect } from 'react'
import Link from 'next/link'
import "../globals.css"
{/* <Image
                src="/opening.jpg"
                alt="Home Logo"
                className='w-full pr-[19%]'
                width={700}
                height={700}
            /> */}
const Header = () => {
    useEffect(()=>{
        let hambclose = document.getElementById("hambclose");
        var hamb = document.getElementById("hamb");
        var menu = document.getElementById("menu");
        const openmenu = () => {
            menu.style.left = "0";
            hamb.style.display = "none";
            menu.style.width = "100%";
        }
        const closemenu = () => {
            menu.style.left = "100%";
            hamb.style.display = "block";
            menu.style.width = "0";
        }
        hamb.addEventListener("click", openmenu);
        hambclose.addEventListener("click", closemenu);
        window.onscroll = function() {stick()};
        var header = document.getElementById("myheader");
        var sticky = header.offsetTop;
        var signbtn = document.getElementById("signbtn");
        function stick() {
            var headerlink = document.getElementsByClassName("headerlink");
            if (window.scrollY > sticky) {
                header.classList.add("sticky");
                header.classList.add("bg-[#f9f9fb]");
                menu.classList.add("heauto");
                signbtn.classList.add("m30");
                for (let i = 0; i < headerlink.length; i++) {
                    const link = headerlink[i];
                    link.classList.add("m20");
                }
            } else {
                header.classList.remove("sticky");
                header.classList.remove("bg-[#f9f9fb]");
                menu.classList.remove("heauto");
                signbtn.classList.remove("m30");
                for (let i = 0; i < headerlink.length; i++) {
                    const link = headerlink[i];
                    link.classList.remove("m20");
                }
            }
        }
    },[]);
    return (
        <header id='myheader' className='h-[100px] containe flex flex-row items-center'>
            <div className='w-[13%] h-full max-md:w-[50%] w25'>
                <Link href="/">
                    <Image
                        src="/logoNew1.jpg"
                        alt="Logo"
                        className='w-full h-full'
                        width={200}
                        height={100}
                    />
                </Link>
            </div>
            <div id='menu' className='h-full w-[87%] flex flex-row max-md:absolute max-md:top-0 max-md:left-full max-md:flex-col max-md:h-full max-md:bg-[#333] max-md:transition-all max-md:duration-[0.3s] max-md:ease-in max-md:overflow-x-hidden max-md:w-0'>
                <div id="hambclose" className="hamb hidden max-md:block" htmlFor="side-menu"><span id="hamblineclose" className="hamb-line rot"></span></div>
                <nav className='h-full w-[87%] flex justify-center items-center max-md:flex-col max-md:h-1/2 max-md:w-full max-md:justify-evenly'>
                    <Link className='h-[30px] font-medium flex justify-center items-center mx-[30px] text-black hover:text-[#164E88] max-lg:mx-[10px] max-md:text-[30px] max-md:text-white headerlink' href="/courses">Courses</Link>
                    <Link className='h-[30px] font-medium flex justify-center items-center mx-[30px] text-black hover:text-[#164E88] max-lg:mx-[10px] max-md:text-[30px] max-md:text-white headerlink' href="/price">Pricing</Link>
                    <Link className='h-[30px] font-medium flex justify-center items-center mx-[30px] text-black hover:text-[#164E88] max-lg:mx-[10px] max-md:text-[30px] max-md:text-white headerlink' href="/blog">Blog</Link>
                    <Link className='h-[30px] font-medium flex justify-center items-center mx-[30px] text-black hover:text-[#164E88] max-lg:mx-[10px] max-md:text-[30px] max-md:text-white headerlink' href="/forum">Forum</Link>
                    <Link className='h-[30px] font-medium flex justify-center items-center mx-[30px] text-black hover:text-[#164E88] max-lg:mx-[10px] max-md:text-[30px] max-md:text-white headerlink text-center' href="/contact">Contact Us</Link>
                    <Link className='h-[30px] font-medium flex justify-center items-center mx-[30px] text-black hover:text-[#164E88] max-lg:mx-[10px] max-md:text-[30px] max-md:text-white headerlink text-center' href="/about">About Us</Link>
                </nav>
                <div id='signbtn' className='w-[13%] h-full flex justify-end items-center max-md:h-[30%] max-md:w-full max-md:justify-center'>
                    <Link style={{display:"flex"}} className="text-black bg-[#f9f9fb] border-[1px] border-[#999] h-[50px] w-[130px] rounded-[10px] hover:bg-[#164E88] hover:text-white justify-center items-center font-bold transition-all duration-300 max-md:w-[250px] max-md:h-[65px] max-md:text-[25px]" href="/signup">Sign up</Link>
                </div>
            </div>
            <div id="hamb" className="hamb hidden max-md:block" htmlFor="side-menu"><span id="hambline" className="hamb-line"></span></div>
        </header>
    )
}
export default Header;