import Image from "next/image";
import Link from "next/link";
const PersonalDevelopment = () => {
    return (
        <section className="containe flex flex-col h-[800px]">
            <h1 className="text-[25px] font-[500] ml-[20px] mt-[30px] max-sm:text-[20px]">Unlock Your Potential with Personal Development Courses</h1>
            <div className="h-[85%] w-full flex flex-row overflow-x-auto items-center">
                <div className="flex flex-col h-[85%] w-[25%] items-center bg-white rounded-[20px] flex-grow-0 flex-shrink-0 basis-auto mr-[35px] hover:scale-105 hover:transition-all hover:shadow-lg max-[1024px]:w-[30%] max-[768px]:w-[50%] max-[450px]:w-[90%] ml-[10px] max-[1440px]:w-[25%] max-[2560px]:w-[20%]">
                    <Image
                        src="/1stperdevcourse.jfif"
                        alt="Home Logo"
                        className='w-[95%] h-[250px] rounded-[20px] mt-[10px] object-cover'
                        width={700}
                        height={700}
                    />
                    <div className="flex flex-col w-full">
                        <div className="flex flex-col pl-[20px] h-[150px] justify-center">
                            <div className="h-[35px] w-[180px] text-[#164E88] bg-[#E5F0F1] text-[15px] font-[600] flex justify-center items-center rounded-[11px] max-[350px]:mt-[5px]">Personal Development</div>
                            <Link href={"#"} className="text-[20px] font-[500] mt-[10px] text-[#4b4848] hover:text-[#164E88] max-[350px]:mt-0">Mindfulness and Stress Management</Link>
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
                        src="/2ndperdevcourse.jpg"
                        alt="Home Logo"
                        className='w-[95%] h-[250px] rounded-[20px] mt-[10px]'
                        width={700}
                        height={700}
                    />
                    <div className="flex flex-col w-full">
                        <div className="flex flex-col pl-[20px] h-[150px] justify-center">
                            <div className="h-[35px] w-[180px] text-[#164E88] bg-[#E5F0F1] text-[15px] font-[600] flex justify-center items-center rounded-[11px] max-[350px]:mt-[5px]">Personal Development</div>
                            <Link href={"#"} className="text-[20px] font-[500] mt-[10px] text-[#4b4848] hover:text-[#164E88] max-[350px]:mt-0">Goal Setting for Success</Link>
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
                        src="/3rdperdevcourse.webp"
                        alt="Home Logo"
                        className='w-[95%] h-[250px] rounded-[20px] mt-[10px]'
                        width={700}
                        height={700}
                    />
                    <div className="flex flex-col w-full">
                        <div className="flex flex-col pl-[20px] h-[150px] justify-center">
                            <div className="h-[35px] w-[180px] text-[#164E88] bg-[#E5F0F1] text-[15px] font-[600] flex justify-center items-center rounded-[11px] max-[350px]:mt-[5px]">Personal Development</div>
                            <Link href={"#"} className="text-[20px] font-[500] mt-[10px] text-[#4b4848] hover:text-[#164E88] max-[350px]:mt-0">Effective Time Management Techniques</Link>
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
                        src="/4thperdevcourse.webp"
                        alt="Home Logo"
                        className='w-[95%] h-[250px] rounded-[20px] mt-[10px]'
                        width={700}
                        height={700}
                    />
                    <div className="flex flex-col w-full">
                        <div className="flex flex-col pl-[20px] h-[150px] justify-center">
                            <div className="h-[35px] w-[180px] text-[#164E88] bg-[#E5F0F1] text-[15px] font-[600] flex justify-center items-center rounded-[11px] max-[350px]:mt-[5px]">Personal Development</div>
                            <Link href={"#"} className="text-[20px] font-[500] mt-[10px] text-[#4b4848] hover:text-[#164E88] max-[350px]:mt-0">Building Self-Confidence and Resilience</Link>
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
                        src="/5thperdevcourse.jpg"
                        alt="Home Logo"
                        className='w-[95%] h-[250px] rounded-[20px] mt-[10px] object-cover'
                        width={700}
                        height={700}
                    />
                    <div className="flex flex-col w-full">
                        <div className="flex flex-col pl-[20px] h-[150px] justify-center">
                            <div className="h-[35px] w-[180px] text-[#164E88] bg-[#E5F0F1] text-[15px] font-[600] flex justify-center items-center rounded-[11px] max-[350px]:mt-[5px]">Personal Development</div>
                            <Link href={"#"} className="text-[20px] font-[500] mt-[10px] text-[#4b4848] hover:text-[#164E88] max-[350px]:mt-0">Emotional Intelligence Mastery</Link>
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
            <Link href={'/courses/Personal-Development'} className="h-[60px] w-[240px] text-[20px] flex items-center justify-center mx-auto my-[40px] bg-[#164E88] text-white border-[1px] border-[#999] hover:bg-[#f9f9fb] hover:text-black transition-all duration-300">Want to see More?</Link>
        </section>
    );
}

export default PersonalDevelopment;