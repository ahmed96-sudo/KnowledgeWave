import Image from 'next/image'
import Link from 'next/link'
const Trustclient = () => {
    return (
        <section>
            <div>
                <h1>Our Trusted Clients</h1>
                <p>Take High Quality Online Courses from the best online instructors around the World & Develop your Skills.</p>
            </div>
            <div>
                <div>
                    <div>
                        <p>&apos;&apos;Aenean Valputate massa consequat sapien imperdiet rhoncus. Ut at auctor purus, ac varius dolor. In aliquet erat eu est auctor porttitor.&apos;&apos;</p>
                        <div>
                            <h5>Larry Diamond</h5>
                            <p>Chief Executive Officer, Linseas</p>
                        </div>
                    </div>
                    <div>
                        <Image
                            src="/opening.jpg"
                            alt="Home Logo"
                            className='w-full pr-[19%]'
                            width={700}
                            height={700}
                        />
                    </div>
                </div>
                <div className="hidden">
                    <div>
                        <p>&apos;&apos;Aenean Valputate massa consequat sapien imperdiet rhoncus. Ut at auctor purus, ac varius dolor. In aliquet erat eu est auctor porttitor.&apos;&apos;</p>
                        <div>
                            <h5>Larry Diamond</h5>
                            <p>Chief Executive Officer, Linseas</p>
                        </div>
                    </div>
                    <div>
                        <Image
                            src="/opening.jpg"
                            alt="Home Logo"
                            className='w-full pr-[19%]'
                            width={700}
                            height={700}
                        />
                    </div>
                </div>
                <div className="hidden">
                    <div>
                        <p>&apos;&apos;Aenean Valputate massa consequat sapien imperdiet rhoncus. Ut at auctor purus, ac varius dolor. In aliquet erat eu est auctor porttitor.&apos;&apos;</p>
                        <div>
                            <h5>Larry Diamond</h5>
                            <p>Chief Executive Officer, Linseas</p>
                        </div>
                    </div>
                    <div>
                        <Image
                            src="/opening.jpg"
                            alt="Home Logo"
                            className='w-full pr-[19%]'
                            width={700}
                            height={700}
                        />
                    </div>
                </div>
            </div>
            <div>
                <div>
                    <Image
                        src="/opening.jpg"
                        alt="Home Logo"
                        className='w-full pr-[19%]'
                        width={700}
                        height={700}
                    />
                </div>
                <div>
                    <Image
                        src="/opening.jpg"
                        alt="Home Logo"
                        className='w-full pr-[19%]'
                        width={700}
                        height={700}
                    />
                </div>
            </div>
        </section>
    )
}
export default Trustclient;